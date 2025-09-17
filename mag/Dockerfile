# Utilisation de l'image officielle de Node.js
FROM node:18-alpine 

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers package.json et package-lock.json pour installer les dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier tout le code source dans le conteneur
COPY . .

# Set environment variable for production build
ENV NODE_ENV=production
ENV REACT_APP_API_URL=http://backend:5000

# Construire l'application React
RUN npm run build

# Install serve to run the application
RUN npm install -g serve

# Exposer le port 3000
EXPOSE 3000

# Commande de démarrage
CMD ["serve", "-s", "build", "-l", "3000"]
