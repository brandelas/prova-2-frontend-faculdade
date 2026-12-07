# Imagem única dos containers Node: nodeweb, nodewebsocket, nodemcp, nodecommand, os workers e o compilador do Vite.
# Cada container escolhe o próprio entrypoint pelo "command:" do docker-compose.yml.
FROM node:24-slim

# netcat: só para as provas de rede do README (nc -zv postgres_host 5432 de dentro do nodeweb)
RUN apt-get update \
    && apt-get install -y --no-install-recommends netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependências instaladas EM TEMPO DE BUILD, a partir do lock
COPY package.json package-lock.json ./
RUN npm ci

# Código da aplicação (o .dockerignore deixa de fora node_modules, public, .env)
COPY . .

# Pasta das imagens enviadas: no compose vira o volume nomeado storage-volume
RUN mkdir -p storage/users
