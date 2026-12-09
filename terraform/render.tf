# The free plan has no pre-deploy command: the image's CMD applies the migrations
# before it starts the API (see apps/api/Dockerfile). No start_command override here:
# Render splits it on spaces and keeps the quotes, which breaks `sh -c '...'`.
resource "render_web_service" "api" {
  name              = "${var.project_name}-api"
  plan              = "free"
  region            = var.render_region
  health_check_path = "/api/health"

  runtime_source = {
    docker = {
      repo_url        = var.repository_url
      branch          = var.repository_branch
      dockerfile_path = "./apps/api/Dockerfile"
      context         = "."
      auto_deploy     = true

      # Only the API and its workspace dependencies trigger a new build.
      build_filter = {
        paths = [
          "apps/api/**",
          "packages/**",
          "tooling/**",
          "package.json",
          "pnpm-lock.yaml",
          "pnpm-workspace.yaml",
        ]
      }
    }
  }

  env_vars = {
    PERSISTENCE  = { value = "postgres" }
    DATABASE_URL = { value = local.database_url }
  }
}
