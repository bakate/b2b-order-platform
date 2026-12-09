#!/bin/bash
# Writes /opt/app/.env from the project's SSM parameters. Rerun before each
# deployment: it is idempotent and picks up a rotated password.
set -euo pipefail

region="${aws_region}"
prefix="/${project_name}/db"
env_file="/opt/app/.env"

read_parameter() {
  aws ssm get-parameter \
    --region "$region" \
    --name "$prefix/$1" \
    --with-decryption \
    --query Parameter.Value \
    --output text
}

host="$(read_parameter host)"
port="$(read_parameter port)"
name="$(read_parameter name)"
username="$(read_parameter username)"
# Terraform generates the password without special characters, so it needs no URL encoding.
password="$(read_parameter password)"

# RDS PostgreSQL requires TLS; verify-full checks the certificate against the RDS CA bundle.
database_url="postgres://$username:$password@$host:$port/$name?sslmode=verify-full&sslrootcert=${rds_ca_container_path}"

# The file holds the database password: readable by root only, replaced atomically.
umask 077
temporary_file="$(mktemp "$env_file.XXXXXX")"
printf 'PERSISTENCE=postgres\nDATABASE_URL=%s\n' "$database_url" > "$temporary_file"
mv "$temporary_file" "$env_file"

echo "Wrote $env_file for $host:$port/$name."
