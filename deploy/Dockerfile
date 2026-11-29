# Plataforma «Buscador de Huánuco»: sitio estático servido por nginx en Cloud Run.
FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY plataforma/ /usr/share/nginx/html/
RUN rm -rf /usr/share/nginx/html/contenido /usr/share/nginx/html/_visor_actual.html
EXPOSE 8080
