locals {
  rds_ca_file_name           = "rds-global-bundle.pem"
  rds_ca_container_directory = "/etc/ssl/rds"
}

data "aws_ssm_parameter" "ubuntu_ami" {
  name = "/aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}


resource "aws_instance" "api" {
  ami                    = data.aws_ssm_parameter.ubuntu_ami.value
  instance_type          = var.ec2_instance_type
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.ec2.id]
  iam_instance_profile   = aws_iam_instance_profile.ec2.name

  # No SSH key: connection is made via SSM Session Manager
  user_data = templatefile("${path.module}/user_data.sh.tpl", {
    api_container_port         = "3000"
    api_image                  = "bakate/b2b-order-platform-api:latest"
    project_name               = var.project_name
    rds_ca_file_name           = local.rds_ca_file_name
    rds_ca_container_directory = local.rds_ca_container_directory
    render_env_script = templatefile("${path.module}/render_env.sh.tpl", {
      aws_region            = var.aws_region
      project_name          = var.project_name
      rds_ca_container_path = "${local.rds_ca_container_directory}/${local.rds_ca_file_name}"
    })
  })

  metadata_options {
    http_endpoint = "enabled"
    http_tokens   = "required"
  }

  tags = {
    Name = "${var.project_name}-api"
  }
}

resource "aws_eip" "api" {
  instance = aws_instance.api.id
  domain   = "vpc"

  tags = {
    Name = "${var.project_name}-api-eip"
  }
}