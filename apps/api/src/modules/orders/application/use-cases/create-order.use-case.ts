import type { ProductRepository } from "#src/modules/catalog/application/ports/product-repository.port";
import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import { Order, type OrderError } from "#src/modules/orders/domain/order";
import type { Clock } from "#src/shared/application/ports/clock";
import type { IdGenerator } from "#src/shared/application/ports/id-generator";
import { failure, type Result } from "#src/shared/result";

type CreateOrderCommand = {
	readonly customerId: string;
	readonly lines: ReadonlyArray<{
		readonly productId: string;
		readonly quantity: number;
	}>;
};

export type CreateOrderError =
	| OrderError
	| {
			readonly code: "PRODUCT_NOT_FOUND";
			readonly message: string;
	  };

type CreateOrderDependencies = {
	readonly productRepository: ProductRepository;
	readonly orderRepository: OrderRepository;
	readonly clock: Clock;
	readonly idGenerator: IdGenerator;
};

export class CreateOrderUseCase {
	constructor(private readonly dependencies: CreateOrderDependencies) {}

	async execute({
		customerId,
		lines,
	}: CreateOrderCommand): Promise<Result<Order, CreateOrderError>> {
		const { productRepository, orderRepository, clock, idGenerator } =
			this.dependencies;
		const products = await productRepository.findActiveByIds({
			productIds: lines.map((line) => line.productId),
		});
		const productsById = new Map(
			products.map((product) => [product.id, product]),
		);
		const orderLines = lines.flatMap(({ productId, quantity }) => {
			const product = productsById.get(productId);

			return product === undefined
				? []
				: [
						{
							id: idGenerator.generate(),
							productId: product.id,
							sku: product.sku,
							productName: product.name,
							quantity,
							unitPriceCents: product.unitPriceCents,
							currency: product.currency,
						},
					];
		});

		if (orderLines.length !== lines.length) {
			return failure({
				error: {
					code: "PRODUCT_NOT_FOUND",
					message: "One or more products do not exist.",
				},
			});
		}

		const result = Order.create({
			id: idGenerator.generate(),
			customerId,
			lines: orderLines,
			now: clock.now(),
		});

		if (result.success) {
			await orderRepository.save({ order: result.value });
		}

		return result;
	}
}
