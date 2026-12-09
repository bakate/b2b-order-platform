import type {
	Order,
	OrderLine,
	OrderStatus,
} from "#src/modules/orders/domain/order";

export type OrderResponseDto = {
	readonly id: string;
	readonly customerId: string;
	readonly status: OrderStatus;
	readonly totalCents: number;
	readonly currency: string;
	readonly lines: ReadonlyArray<OrderLine>;
	readonly createdAt: string;
};

export type CreateOrderResponseDto = {
	readonly order: OrderResponseDto;
};

export type ListOrdersResponseDto = {
	readonly orders: ReadonlyArray<OrderResponseDto>;
};

const byProductName = (left: OrderLine, right: OrderLine): number =>
	left.productName.localeCompare(right.productName);

export const toOrderResponseDto = ({
	order,
}: {
	readonly order: Order;
}): OrderResponseDto => ({
	id: order.id,
	customerId: order.customerId,
	status: order.status,
	totalCents: order.totalCents,
	currency: order.currency,
	lines: order.lines.toSorted(byProductName),
	createdAt: order.createdAt.toISOString(),
});
