-- Runs once, when the volume is created: a separate database for e2e tests,
-- so `pnpm test:e2e` never wipes your local data.
CREATE DATABASE b2b_order_platform_test OWNER b2b_order_platform;
