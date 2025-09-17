@echo off
cd /d %~dp0
docker exec -i mag2-db-1 mysqldump -u root gestion_articles > mag2-db-dump.sql