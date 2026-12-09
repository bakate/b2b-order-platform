# The API image is built on the EC2 instance

The development machines are Apple Silicon (ARM64) and the instance is AMD64. Cross-building `linux/amd64` through QEMU was unreliable, so the image is built on EC2 from a checkout of the repository. The instance is small: a build can exhaust its memory and drop the SSM agent (`TargetNotConnected`), so it relies on a 2 GiB swap file. A registry built by CI would replace this if the demo lived longer.
