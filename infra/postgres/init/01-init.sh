#!/usr/bin/env bash
set -euo pipefail

# Enable pgvector and create separate schema-owner and NOBYPASSRLS runtime roles.
# Uses psql \gexec with format(%L) so passwords are safely quoted outside DO blocks.
psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  -v db_name="$POSTGRES_DB" \
  -v owner_password="${IUI_OWNER_PASSWORD:-change-me-owner-password}" \
  -v app_password="${IUI_APP_PASSWORD:-change-me-app-password}" <<'SQL'
CREATE EXTENSION IF NOT EXISTS vector;

SELECT format('CREATE ROLE iui_owner LOGIN PASSWORD %L', :'owner_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'iui_owner')
\gexec

SELECT format(
  'CREATE ROLE iui_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD %L',
  :'app_password'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'iui_app')
\gexec

GRANT CREATE ON DATABASE :"db_name" TO iui_owner;
GRANT USAGE, CREATE ON SCHEMA public TO iui_owner;
GRANT USAGE ON SCHEMA public TO iui_app;

ALTER DEFAULT PRIVILEGES FOR ROLE iui_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iui_app;

ALTER DEFAULT PRIVILEGES FOR ROLE iui_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO iui_app;
SQL
