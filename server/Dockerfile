# Utilisation de l'image officielle de Node.js
FROM node:18-alpine 

# Définir le répertoire de travail
WORKDIR /app

# Installer netcat pour le script wait-for-it
RUN apk add --no-cache netcat-openbsd

# Copier les fichiers package.json et package-lock.json pour installer les dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier tout le code source dans le conteneur
COPY . .
COPY wait-for-it.sh /wait-for-it.sh
RUN chmod +x /wait-for-it.sh

# Set environment variables
ENV NODE_ENV=production
ENV DB_HOST=db
ENV DB_USER=root
ENV DB_PASSWORD=
ENV DB_NAME=gestion_articles
ENV DB_PORT=3306

# Exposer le port 5000 (port du serveur backend)
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/data || exit 1

# Commande pour démarrer le serveur avec wait-for-it
CMD ["/wait-for-it.sh", "db", "3306", "node", "server.js"]
