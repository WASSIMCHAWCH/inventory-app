#!/bin/bash

# Nom du conteneur MySQL (d'après docker-compose.yml)
CONTAINER_NAME="mag-2-db-1"  # ou adapte-le selon le nom réel de ton conteneur
DB_NAME="gestion_articles"
DB_USER="root"
DB_PASSWORD=""  # vide si pas de mot de passe
BACKUP_FILE="backup-$(date +%Y%m%d-%H%M%S).sql"

# Commande de backup
docker exec $CONTAINER_NAME mysqldump -u$DB_USER --password="$DB_PASSWORD" $DB_NAME > $BACKUP_FILE

echo "Backup terminé : $BACKUP_FILE