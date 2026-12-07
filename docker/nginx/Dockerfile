# Nginx do curso: serve o public-volume (estáticos do Vite) e repassa /api/ ao nodeweb
FROM nginx:stable-alpine

RUN rm /etc/nginx/conf.d/default.conf

# Na subida o nginx troca as ${VARIAVEIS} do template e gera o default.conf
COPY ./docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
