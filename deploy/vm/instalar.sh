#!/usr/bin/env bash
# Instala o Girofy numa VM limpa (Ubuntu/Debian), incluindo a e2-micro gratuita do Google Cloud.
# Uso: curl -fsSL https://raw.githubusercontent.com/girofy/Prospect/main/deploy/vm/instalar.sh | sudo bash
set -euo pipefail

DIR=/opt/girofy

echo ">> Memória extra (swap de 2 GB): a e2-micro tem só 1 GB e o build precisa de mais."
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo ">> Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

echo ">> Código"
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" pull --ff-only
else
  apt-get install -y git >/dev/null
  git clone https://github.com/girofy/Prospect.git "$DIR"
fi

cd "$DIR/deploy/vm"
if [ ! -f .env ]; then
  cp .env.example .env
  echo
  echo "Falta preencher o arquivo $DIR/deploy/vm/.env"
  echo "Abra com:  sudo nano $DIR/deploy/vm/.env"
  echo "Depois rode de novo este mesmo comando."
  exit 0
fi

echo ">> Subindo app, Evolution e túnel"
docker compose up -d --build
docker compose ps
echo
echo "Pronto. Painel: https://painel.girofy.site  (reconecte o WhatsApp pelo QR em Ajustes)."
