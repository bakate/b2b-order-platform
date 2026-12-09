import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import type { Order } from "#src/modules/orders/domain/order";

type ListOrdersQuery = {
	readonly customerId: string;
};

export class ListOrdersUseCase {
	constructor(
		private readonly dependencies: {
			readonly orderRepository: OrderRepository;
		},
	) {}

	async execute({
		customerId,
	}: ListOrdersQuery): Promise<ReadonlyArray<Order>> {
		return this.dependencies.orderRepository.findByCustomerId({ customerId });
	}
}
