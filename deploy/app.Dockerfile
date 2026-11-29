# Buscador de Huánuco · backend (FastAPI) + frontend (React) en un solo contenedor de Cloud Run.
# 1) compila el frontend; 2) instala la API y copia el build, las páginas estáticas y los datos.
FROM node:22-alpine AS front
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 UV_COMPILE_BYTECODE=1 PORT=8080
RUN pip install --no-cache-dir uv==0.11.16
WORKDIR /srv/backend
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/app ./app
COPY plataforma/ /srv/plataforma/
COPY --from=front /src/frontend/dist /srv/frontend/dist
EXPOSE 8080
CMD ["sh", "-c", ".venv/bin/uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --proxy-headers"]
