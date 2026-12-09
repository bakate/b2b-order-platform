output "api_url" {
  description = "Public URL of the API on Render. Netlify proxies /api/* to it."
  value       = render_web_service.api.url
}

output "api_health_url" {
  description = "Health check of the API."
  value       = "${render_web_service.api.url}/api/health"
}

output "neon_project_id" {
  description = "Neon project that hosts the database."
  value       = neon_project.this.id
}
