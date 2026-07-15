variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "eu-west-3"
}

variable "project_name" {
  description = "Project name, used to prefix resources"
  type        = string
  default     = "b2b-order-platform"
}

variable "vpc_cidr" {
  description = "VPC CIDR block"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidr" {
  description = "public subnet CIDR blocks"
  type        = string
  default     = "10.0.1.0/24"
}

variable "private_a_subnet_cidr" {
  description = "private subnet CIDR block (RDS)"
  type        = string
  default     = "10.0.2.0/24"
}

variable "private_b_subnet_cidr" {
  description = "private subnet CIDR block (RDS require two subnet at least)"
  type        = string
  default     = "10.0.3.0/24"
}

variable "availability_zones" {
  description = "Availability zones"
  type        = list(string)
  default     = ["eu-west-3a", "eu-west-3b"]
}

variable "ec2_instance_type" {
  type        = string
  description = "EC2 instance type for the API (t3.micro to stay in free tier)"
  default     = "t3.micro"
}

variable "rds_instance_class" {
  type        = string
  description = "RDS class instance"
  default     = "db.t3.micro"
}

variable "db_name" {
  type        = string
  description = "PostgreSQL database name"
  default     = "b2b_order_platform"
}

variable "db_username" {
  type        = string
  description = "PostgreSQL database username"
  default     = "b2b_admin"
}



