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


mkdir -p /opt/app
cat > /opt/app/Caddyfile <<EOF
:80 {
	reverse_proxy api:${api_container_port}
}
EOF

# docker-compose.yml : Caddy makes the reverse proxy + automatic HTTPS,
# "api" is a placeholder to be replaced with your own image once built
# (ex: pushed to Docker Hub or ECR).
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
EOF

echo "Bootstrap finished. Edit /opt/app/docker-compose.yml with your image, then: cd /opt/app && docker compose up -d"