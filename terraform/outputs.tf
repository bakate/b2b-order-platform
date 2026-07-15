output "api_public_ip" {
  description = "Public Elastic IP of the EC2 instance"
  value       = aws_eip.api.public_ip
}

output "rds_endpoint" {
  description = "RDS endpoint, accessible only from the VPC"
  value       = aws_db_instance.main.address
}

output "ssm_connect_command" {
  description = "Command to connect to the EC2 instance through SSM"
  value       = "aws ssm start-session --target ${aws_instance.api.id} --region ${var.aws_region}"
}