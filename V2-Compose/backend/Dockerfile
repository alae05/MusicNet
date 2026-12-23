# Image officielle Node.js légère
FROM node:24-alpine

# Dossier de travail dans le conteneur
WORKDIR /app

# Copier package.json et installer Express
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js providers.js MusicController.js CachePistes.js tests.js ./

# Exposer le port du serveur Express
EXPOSE 3002

# Démarrer le serveur Node.js
CMD ["node", "server.js"]
