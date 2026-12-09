import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import { Logger } from "nestjs-pino";

import type { AppConfigService } from "./config/app.config";
import { setupApiDocumentation } from "./shared/presentation/api-documentation";
import { API_GLOBAL_PREFIX } from "./shared/presentation/api-routes";

export function configureApp({
	app,
}: {
	readonly app: INestApplication;
}): void {
	const configService: AppConfigService = app.get(ConfigService);

	app.useLogger(app.get(Logger));
	app.use(helmet());
	app.setGlobalPrefix(API_GLOBAL_PREFIX);
	app.enableShutdownHooks();
	setupApiDocumentation({ app });

	const allowedOrigin = configService.get("CORS_ORIGIN", { infer: true });

	if (allowedOrigin !== undefined) {
		app.enableCors({ origin: allowedOrigin });
	}
}
