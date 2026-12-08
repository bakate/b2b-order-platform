import { failure, type Result, success } from "../../../shared/result";

export type OrderError = {
	readonly code: "EMPTY_ORDER" | "INVALID_QUANTITY" | "MIXED_CURRENCIES";
	readonly message: string;
};

export type OrderStatus = "submitted";

export type OrderLine = {
	readonly id: string;
	readonly productId: string;
	readonly sku: string;
	readonly productName: string;
	readonly quantity: number;
	readonly unitPriceCents: number;
	readonly lineTotalCents: number;
};

type CreateOrderLineParams = Omit<OrderLine, "lineTotalCents"> & {
	readonly currency: string;
};

type OrderProperties = {
	readonly id: string;
	readonly customerId: string;
	readonly status: OrderStatus;
	readonly totalCents: number;
	readonly currency: string;
	readonly lines: ReadonlyArray<OrderLine>;
	readonly createdAt: Date;
};

type CreateOrderParams = {
	readonly id: string;
	readonly customerId: string;
	readonly lines: ReadonlyArray<CreateOrderLineParams>;
	readonly now: Date;
};

// Amounts are stored as PostgreSQL integers.
const maximumTotalCents = 2_147_483_647;

export class Order {
	private constructor(private readonly properties: OrderProperties) {}

	static create({
		id,
		customerId,
		lines,
		now,
	}: CreateOrderParams): Result<Order, OrderError> {
		const currency = lines[0]?.currency;

		if (currency === undefined) {
			return failure({
				error: {
					code: "EMPTY_ORDER",
					message: "Order must contain at least one line.",
				},
			});
		}

		if (lines.some((line) => line.currency !== currency)) {
			return failure({
				error: {
					code: "MIXED_CURRENCIES",
					message: "Order lines must use the same currency.",
				},
			});
		}

		if (lines.some((line) => line.quantity <= 0)) {
			return failure({
				error: {
					code: "INVALID_QUANTITY",
					message: "Order line quantity must be greater than zero.",
				},
			});
		}

		const orderLines = lines.map(({ currency: _currency, ...line }) => ({
			...line,
			lineTotalCents: line.quantity * line.unitPriceCents,
		}));

		const totalCents = orderLines.reduce(
			(total, line) => total + line.lineTotalCents,
			0,
		);

		if (totalCents > maximumTotalCents) {
			return failure({
				error: {
					code: "INVALID_QUANTITY",
					message: "Order total is too large.",
				},
			});
		}

		return success({
			value: new Order({
				id,
				customerId,
				status: "submitted",
				totalCents,
				currency,
				lines: orderLines,
				createdAt: now,
			}),
		});
	}

	static fromPersistence(properties: OrderProperties): Order {
		return new Order(properties);
	}

	get id(): string {
		return this.properties.id;
	}

	get customerId(): string {
		return this.properties.customerId;
	}

	get status(): OrderStatus {
		return this.properties.status;
	}

	get totalCents(): number {
		return this.properties.totalCents;
	}

	get currency(): string {
		return this.properties.currency;
	}

	get lines(): ReadonlyArray<OrderLine> {
		return this.properties.lines;
	}

	get createdAt(): Date {
		return new Date(this.properties.createdAt);
	}
}
