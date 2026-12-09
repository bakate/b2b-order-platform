#!/bin/bash
set -euxo pipefail

# --- Docker ---
apt-get update -y
apt-get install -y ca-certificates curl gnupg

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

systemctl enable docker
systemctl start docker

# --- Swap: building the API image on a small instance runs out of memory without it ---
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
fi
swapon --show | grep -q /swapfile || swapon /swapfile
grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab

# --- AWS CLI, to read the SSM parameters ---
snap install aws-cli --classic

# --- RDS CA bundle, mounted read-only into the API container ---
mkdir -p /opt/app/certs
curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
  -o /opt/app/certs/${rds_ca_file_name}

# --- /opt/app/.env from SSM: run before each deployment ---
cat > /opt/app/render-env.sh <<'RENDER_ENV'
${render_env_script}
RENDER_ENV
chmod 700 /opt/app/render-env.sh

cat > /opt/app/Caddyfile <<EOF
:80 {
	reverse_proxy api:${api_container_port}
}
EOF

# Caddy proxies port 80 to the API; the API image is built on this instance.
cat > /opt/app/docker-compose.yml <<EOF
services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
    depends_on:
      - api

  api:
    image: ${api_image}
    restart: unless-stopped
    expose:
      - "${api_container_port}"
    env_file:
      - .env
    volumes:
      - ./certs:${rds_ca_container_directory}:ro
EOF

echo "Bootstrap finished. Build the API image, then run /opt/app/render-env.sh, the migrations and docker compose up -d (see AGENTS.md)."