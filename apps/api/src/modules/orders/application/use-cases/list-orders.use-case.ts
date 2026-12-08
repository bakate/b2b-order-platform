import type { Order } from "../../domain/order";
import type { OrderRepository } from "../ports/order-repository.port";

type ListOrdersQuery = {
	readonly customerId: string;
};

export class ListOrdersUseCase {
	constructor(private readonly orderRepository: OrderRepository) {}

	async execute({
		customerId,
	}: ListOrdersQuery): Promise<ReadonlyArray<Order>> {
		return this.orderRepository.findByCustomerId({ customerId });
	}
}
