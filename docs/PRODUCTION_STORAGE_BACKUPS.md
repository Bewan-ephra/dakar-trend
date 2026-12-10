# Stockage des images et sauvegardes de Dakar Trend

## Images produits

En local, les images sont conservées sur le disque Laravel `public` et servies par l’API `/api/media/...`. En production, configure un stockage objet durable compatible S3, comme Amazon S3 ou Cloudflare R2. Les clés restent uniquement dans `backend/.env` et ne doivent jamais être placées dans une variable `VITE_*`.

Exemple de configuration Laravel en production :

```env
FILESYSTEM_DISK=s3
PRODUCT_MEDIA_DISK=s3

AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_DEFAULT_REGION=auto
AWS_BUCKET=dakar-trend-media
AWS_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
AWS_URL=https://cdn.dakartend.sn
AWS_USE_PATH_STYLE_ENDPOINT=true
```

`AWS_URL` doit être l’URL publique du bucket ou de son CDN. Le bucket doit autoriser la lecture publique des images, ou être placé derrière un CDN public. Ne mets pas une clé secrète dans le frontend. Après modification de l’environnement :

```bash
php artisan optimize:clear
```

En développement local, garde simplement :

```env
FILESYSTEM_DISK=local
PRODUCT_MEDIA_DISK=public
```

et initialise le lien Laravel si nécessaire :

```bash
php artisan storage:link
```

## Sauvegarde MySQL

Le script `backend/scripts/backup-mysql.sh` crée une archive gzip dans `storage/app/backups`, conserve les sauvegardes pendant 14 jours par défaut et utilise un fichier temporaire protégé pour ne pas exposer le mot de passe dans la commande `mysqldump`.

Depuis le dossier `backend` sur un serveur Linux :

```bash
chmod +x scripts/backup-mysql.sh
./scripts/backup-mysql.sh
```

Le script utilise les variables `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `BACKUP_DIR` et `BACKUP_RETENTION_DAYS` du fichier `.env` ou de l’environnement du processus.

Pour une sauvegarde quotidienne à 03:15, une tâche cron peut appeler :

```cron
15 3 * * * cd /var/www/dakar-trend/backend && /usr/bin/env bash scripts/backup-mysql.sh >> storage/logs/backup.log 2>&1
```

Une sauvegarde sur le même serveur ne suffit pas contre une panne ou une compromission. Copie régulièrement les fichiers `.sql.gz` vers un stockage séparé et chiffré, avec une rétention plus longue. Teste la restauration au moins une fois avant l’ouverture publique :

```bash
gunzip -c storage/app/backups/dakar-trend-AAAAmmjjTHHMMSSZ.sql.gz | mysql -h 127.0.0.1 -u utilisateur -p dakar_trend_restore
```

Le dossier des sauvegardes est ignoré par Git. Ne committe jamais une archive SQL, même temporairement.
