#!/usr/bin/env bash
# Despliega el sistema nuevo (API FastAPI + frontend React) en Cloud Run, privado con IAP.
# Mismo servicio y mismos permisos que deploy.sh; cambia solo la imagen (deploy/app.Dockerfile).
# Uso (desde Cloud Shell, en la raíz del repo, rama feat/rediseno-inmersivo o main cuando esté fusionada):
#   PROJECT_ID=mi-proyecto REGION=us-central1 ALLOWED="user:ana@gmail.com,user:otra@gmail.com" bash deploy/deploy-app.sh
# Con usuario y contraseña compartidos en vez del login de Google (IAP):
#   PROJECT_ID=mi-proyecto CLAVE='una-clave-larga' [USUARIO=jurado] bash deploy/deploy-app.sh
#   (la clave va como variable de entorno del servicio, nunca al repo; protege también la API del corpus)
# Para abrirla al público después del 30-nov:  PUBLICO=1 bash deploy/deploy-app.sh
# ⚠️  NO uses PUBLICO=1 mientras /api/medium/{clave} y /api/registros/{clave} sirvan las cuerdas del corpus:
#     sin IAP, cualquiera podría descargar el corpus crudo pieza por pieza, y las bases prohíben redistribuirlo
#     (§8; causal de descalificación en §15). Antes de abrirla, cierra o limita esas dos rutas.
set -euo pipefail
: "${PROJECT_ID:?Falta PROJECT_ID}"
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-buscador-huanuco}"
ALLOWED="${ALLOWED:-}"
MEMORY="${MEMORY:-1Gi}"   # la API carga ~23 MB de JSON en memoria; 512Mi queda justo

gcloud config set project "$PROJECT_ID" >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iap.googleapis.com

# 1. Datos del visor: se generan desde el corpus oficial (no se guardan en el repo, bases §8).
# Se regeneran si faltan o si el análisis cambió después de generarlos (p. ej. al traer una rama nueva).
if [ ! -f plataforma/datos/quipus_visor.json ] || [ analysis/run.py -nt plataforma/datos/quipus_visor.json ]; then
  echo "Generando datos desde Open Quipu…"
  [ -d analysis/data/open-quipu ] || git clone --depth 1 https://github.com/open-quipu/quipus.git analysis/data/open-quipu
  (cd analysis && python3 run.py --data data/open-quipu --reps 500 --reps-align 20)
  cp analysis/viewer/data.json plataforma/datos/quipus_visor.json
  (cd analysis && python3 explore/fichas.py --data data/open-quipu)   # coincidencias.json
fi
# Cuerdas crudas de la edición Medium para el comparador cuerda a cuerda (tampoco se guardan en el repo).
if [ ! -f plataforma/datos/quipus_medium.json ]; then
  [ -d analysis/data/open-quipu ] || git clone --depth 1 https://github.com/open-quipu/quipus.git analysis/data/open-quipu
  python3 scripts/export_cords.py --db analysis/data/open-quipu/medium/quipus.sqlite --out plataforma/datos/quipus_medium.json
fi

# 2. Construir y desplegar (Cloud Build con deploy/Dockerfile).
cp deploy/app.Dockerfile Dockerfile
trap 'rm -f Dockerfile' EXIT
if [ -n "${CLAVE:-}" ]; then
  # Sin IAP, pero la app pide usuario y contraseña (Basic Auth) en todas las rutas.
  # «^@^» cambia el separador de --set-env-vars para que la clave pueda llevar comas.
  gcloud run deploy "$SERVICE" --source . --region "$REGION" --port 8080 \
    --allow-unauthenticated --no-iap --memory "$MEMORY" --max-instances 3 \
    --set-env-vars "^@^QUIPU_CLAVE=${CLAVE}@QUIPU_USUARIO=${USUARIO:-jurado}"
  echo "Publicado con contraseña. Usuario: ${USUARIO:-jurado}"
elif [ "${PUBLICO:-0}" = "1" ]; then
  echo "⚠️  PUBLICO=1: /api/medium y /api/registros quedan sin IAP y sirven el corpus crudo (bases §8). Ctrl-C en 10 s para cancelar." >&2; sleep 10
  gcloud run deploy "$SERVICE" --source . --region "$REGION" --port 8080 \
    --allow-unauthenticated --no-iap --memory "$MEMORY" --max-instances 3
  echo "Publicado sin restricción."
else
  gcloud run deploy "$SERVICE" --source . --region "$REGION" --port 8080 \
    --no-allow-unauthenticated --iap --memory "$MEMORY" --max-instances 3 --remove-env-vars QUIPU_CLAVE
  # 3. Quién puede entrar (cuentas de Google).
  PN=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
  gcloud run services add-iam-policy-binding "$SERVICE" --region "$REGION" \
    --member="serviceAccount:service-${PN}@gcp-sa-iap.iam.gserviceaccount.com" --role=roles/run.invoker >/dev/null
  IFS=',' read -ra M <<< "$ALLOWED"
  for m in "${M[@]}"; do
    [ -n "$m" ] && gcloud iap web add-iam-policy-binding --resource-type=cloud-run --service="$SERVICE" \
      --region="$REGION" --member="$m" --role=roles/iap.httpsResourceAccessor >/dev/null && echo "Acceso: $m"
  done
fi
gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)'
