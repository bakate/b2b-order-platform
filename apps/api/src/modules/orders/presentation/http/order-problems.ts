import { HttpStatus } from "@nestjs/common";

import type { CreateOrderError } from "#src/modules/orders/application/use-cases/create-order.use-case";
import type { ProblemKind } from "#src/shared/presentation/problem-details";

type OrderProblem = ProblemKind & { readonly status: HttpStatus };

// RFC 9457: clients match on `type`, so a published type never changes.
export const orderProblems = {
	empty: {
		type: "order/empty",
		title: "The order has no line.",
		status: HttpStatus.UNPROCESSABLE_ENTITY,
	},
	invalidQuantity: {
		type: "order/invalid-quantity",
		title: "A quantity or the order total is out of range.",
		status: HttpStatus.UNPROCESSABLE_ENTITY,
	},
	mixedCurrencies: {
		type: "order/mixed-currencies",
		title: "The order mixes products priced in different currencies.",
		status: HttpStatus.UNPROCESSABLE_ENTITY,
	},
	productNotFound: {
		type: "order/product-not-found",
		title: "A product of the order does not exist or is inactive.",
		status: HttpStatus.UNPROCESSABLE_ENTITY,
	},
} as const satisfies Record<string, OrderProblem>;

export const orderProblemByCreateOrderError = {
	EMPTY_ORDER: orderProblems.empty,
	INVALID_QUANTITY: orderProblems.invalidQuantity,
	MIXED_CURRENCIES: orderProblems.mixedCurrencies,
	PRODUCT_NOT_FOUND: orderProblems.productNotFound,
} as const satisfies Record<CreateOrderError["code"], OrderProblem>;
