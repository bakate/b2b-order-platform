import "reflect-metadata";

import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";

import { configureApp } from "./app.setup";
import type { AppConfigService } from "./config/app.config";
import { AppModule } from "./modules/app.module";
import { API_GLOBAL_PREFIX } from "./shared/presentation/api-routes";

async function bootstrap(): Promise<void> {
	const app = await NestFactory.create(AppModule);
	const configService: AppConfigService = app.get(ConfigService);
	const port = configService.get("PORT", { infer: true });

	configureApp({ app });
	await app.listen(port);

	Logger.log(
		`API listening on http://localhost:${port}/${API_GLOBAL_PREFIX}`,
		"Bootstrap",
	);
}

void bootstrap();
