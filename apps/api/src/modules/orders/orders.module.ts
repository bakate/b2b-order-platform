import { Module } from "@nestjs/common";
import { AuthModule } from "#src/modules/auth/auth.module";
import {
	PRODUCT_REPOSITORY,
	type ProductRepository,
} from "#src/modules/catalog/application/ports/product-repository.port";
import { CatalogModule } from "#src/modules/catalog/catalog.module";
import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import {
	ID_GENERATOR,
	type IdGenerator,
} from "#src/shared/application/ports/id-generator";
import {
	DATABASE,
	type Database,
} from "#src/shared/infrastructure/database/database.module";
import {
	ORDER_REPOSITORY,
	type OrderRepository,
} from "./application/ports/order-repository.port";
import { CreateOrderUseCase } from "./application/use-cases/create-order.use-case";
import { ListOrdersUseCase } from "./application/use-cases/list-orders.use-case";
import { DrizzleOrderRepository } from "./infrastructure/persistence/drizzle-order.repository";
import { InMemoryOrderRepository } from "./infrastructure/persistence/in-memory-order.repository";
import { OrdersController } from "./presentation/http/orders.controller";

@Module({
	imports: [AuthModule, CatalogModule],
	controllers: [OrdersController],
	providers: [
		{
			provide: ORDER_REPOSITORY,
			inject: [DATABASE],
			useFactory: (database: Database | null): OrderRepository =>
				database === null
					? new InMemoryOrderRepository()
					: new DrizzleOrderRepository(database),
		},
		{
			provide: CreateOrderUseCase,
			inject: [PRODUCT_REPOSITORY, ORDER_REPOSITORY, CLOCK, ID_GENERATOR],
			useFactory: (
				productRepository: ProductRepository,
				orderRepository: OrderRepository,
				clock: Clock,
				idGenerator: IdGenerator,
			) =>
				new CreateOrderUseCase({
					productRepository,
					orderRepository,
					clock,
					idGenerator,
				}),
		},
		{
			provide: ListOrdersUseCase,
			inject: [ORDER_REPOSITORY],
			useFactory: (orderRepository: OrderRepository) =>
				new ListOrdersUseCase({ orderRepository }),
		},
	],
})
export class OrdersModule {}
