import { Module } from "@nestjs/common";

import { DatabaseModule } from "../../shared/infrastructure/database/database.module";
import { AuthModule } from "../auth/auth.module";
import type { ProductRepository } from "../catalog/application/ports/product-repository.port";
import { CatalogModule, PRODUCT_REPOSITORY } from "../catalog/catalog.module";
import type { OrderRepository } from "./application/ports/order-repository.port";
import { CreateOrderUseCase } from "./application/use-cases/create-order.use-case";
import { ListOrdersUseCase } from "./application/use-cases/list-orders.use-case";
import { PostgresOrderRepository } from "./infrastructure/persistence/postgres-order.repository";
import { OrdersController } from "./presentation/http/orders.controller";

const ORDER_REPOSITORY = Symbol("ORDER_REPOSITORY");

@Module({
	imports: [AuthModule, CatalogModule, DatabaseModule],
	controllers: [OrdersController],
	providers: [
		{
			provide: ORDER_REPOSITORY,
			useClass: PostgresOrderRepository,
		},
		{
			provide: CreateOrderUseCase,
			inject: [PRODUCT_REPOSITORY, ORDER_REPOSITORY],
			useFactory: (
				productRepository: ProductRepository,
				orderRepository: OrderRepository,
			) => new CreateOrderUseCase(productRepository, orderRepository),
		},
		{
			provide: ListOrdersUseCase,
			inject: [ORDER_REPOSITORY],
			useFactory: (orderRepository: OrderRepository) =>
				new ListOrdersUseCase(orderRepository),
		},
	],
})
export class OrdersModule {}
