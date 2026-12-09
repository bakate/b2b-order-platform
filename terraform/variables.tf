variable "project_name" {
  description = "Prefix of the resource names."
  type        = string
  default     = "b2b-order-platform"
}

variable "repository_url" {
  description = "Public Git repository that Render builds the API from."
  type        = string
  default     = "https://github.com/bakate/b2b-order-platform"
}

variable "repository_branch" {
  description = "Branch that Render builds and deploys on each push."
  type        = string
  default     = "main"
}

variable "neon_region" {
  description = "Neon region, close to the Render region."
  type        = string
  default     = "aws-eu-central-1"
}

variable "render_region" {
  description = "Render region, close to the Neon region."
  type        = string
  default     = "frankfurt"
}
