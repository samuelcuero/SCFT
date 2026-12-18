#!/usr/bin/env bash
# EC2 user data for Ubuntu Server 24.04 LTS (arm64 or amd64). Runs once as root on first boot.
# Installs Docker Engine + Compose v2, creates a 2 GB swap file (image builds on a 2 GB instance) and ~/sctf.
set -euo pipefail
exec > >(tee -a /var/log/sctf-user-data.log) 2>&1

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends ca-certificates curl git docker.io docker-compose-v2
apt-get install -y --no-install-recommends docker-buildx || echo "docker-buildx not available; using the classic builder"

systemctl enable --now docker
usermod -aG docker ubuntu

if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

install -d -o ubuntu -g ubuntu -m 755 /home/ubuntu/sctf
touch /var/lib/cloud/instance/sctf-user-data-done
echo "SCTF host ready"
