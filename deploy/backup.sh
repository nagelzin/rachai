#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
name="rachai-$(date -u +%Y%m%dT%H%M%SZ).data"
sudo docker compose --profile maintenance run --rm --no-deps transfer export "/backups/$name"
sha256sum "backups/$name" > "backups/$name.sha256"
printf 'Backup concluido: %s\n' "$name"
# A copia externa e a retencao sao deliberadamente explicitas; nada e apagado aqui.
