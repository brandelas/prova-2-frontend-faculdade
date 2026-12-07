# Imagem única dos containers Node (nodeweb, nodecommand e, nas próximas etapas, websocket, workers e MCP).
# Cada container escolhe o próprio entrypoint pelo "command:" do docker-compose.yml.
FROM node:24-slim

WORKDIR /app

# Dependências instaladas EM TEMPO DE BUILD, a partir do lock
COPY package.json package-lock.json ./
RUN npm ci

# Código da aplicação (o .dockerignore deixa de fora node_modules, public, .env)
COPY . .

# Pasta das imagens enviadas: no compose vira o volume nomeado storage-volume
RUN mkdir -p storage/users
