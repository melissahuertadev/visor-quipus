#!/usr/bin/env bash
# Despliega la plataforma en Cloud Run, privada con IAP hasta que se decida abrirla.
# Uso (desde Cloud Shell, en la raíz del repo, rama feat/plataforma):
#   PROJECT_ID=mi-proyecto REGION=us-central1 ALLOWED="user:ana@gmail.com,user:otra@gmail.com" bash deploy/deploy.sh
# Para abrirla al público después del 30-nov:  PUBLICO=1 bash deploy/deploy.sh
set -euo pipefail
: "${PROJECT_ID:?Falta PROJECT_ID}"
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-buscador-huanuco}"
ALLOWED="${ALLOWED:-}"

gcloud config set project "$PROJECT_ID" >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iap.googleapis.com

# 1. Datos del visor: se generan desde el corpus oficial (no se guardan en el repo, bases §8).
# Se regeneran si faltan o si el análisis cambió después de generarlos (p. ej. al traer una rama nueva).
if [ ! -f plataforma/datos/quipus_visor.json ] || [ analysis/run.py -nt plataforma/datos/quipus_visor.json ]; then
  echo "Generando datos desde Open Quipu…"
  [ -d analysis/data/open-quipu ] || git clone --depth 1 https://github.com/open-quipu/quipus.git analysis/data/open-quipu
  (cd analysis && python3 run.py --data data/open-quipu --reps 500 --reps-align 20)
  cp analysis/viewer/data.json plataforma/datos/quipus_visor.json
fi

# 2. Construir y desplegar (Cloud Build con deploy/Dockerfile).
cp deploy/Dockerfile Dockerfile
trap 'rm -f Dockerfile' EXIT
if [ "${PUBLICO:-0}" = "1" ]; then
  gcloud run deploy "$SERVICE" --source . --region "$REGION" --port 8080 \
    --allow-unauthenticated --no-iap --memory 256Mi --max-instances 3
  echo "Publicado sin restricción."
else
  gcloud run deploy "$SERVICE" --source . --region "$REGION" --port 8080 \
    --no-allow-unauthenticated --iap --memory 256Mi --max-instances 3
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
