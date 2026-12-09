import {
	Body,
	Controller,
	Get,
	Headers,
	HttpStatus,
	Inject,
	Post,
} from "@nestjs/common";
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiUnauthorizedResponse,
	ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import { authProblems } from "#src/modules/auth/presentation/http/auth-problems";
import { SessionAuthenticator } from "#src/modules/auth/presentation/http/session-authenticator";
import { CreateOrderUseCase } from "#src/modules/orders/application/use-cases/create-order.use-case";
import { ListOrdersUseCase } from "#src/modules/orders/application/use-cases/list-orders.use-case";
import {
	PROBLEM_JSON_MEDIA_TYPE,
	ProblemDetailsException,
	problemDetailsOpenApiSchema,
	validationProblemOpenApiSchema,
} from "#src/shared/presentation/problem-details";
import { ZodValidationPipe } from "#src/shared/presentation/zod-validation.pipe";
import {
	type CreateOrderRequest,
	createOrderRequestSchema,
} from "./create-order.request";
import {
	orderProblemByCreateOrderError,
	orderProblems,
} from "./order-problems";
import {
	type CreateOrderResponseDto,
	type ListOrdersResponseDto,
	toOrderResponseDto,
} from "./order-response.dto";
import { ORDERS_CONTROLLER_PATH } from "./order-routes";
import {
	createOrderBodyOpenApiSchema,
	createOrderResponseOpenApiSchema,
	listOrdersResponseOpenApiSchema,
} from "./orders.openapi";

@ApiTags("Orders")
@ApiUnauthorizedResponse({
	description: "Authentication is required.",
	content: {
		[PROBLEM_JSON_MEDIA_TYPE]: {
			schema: problemDetailsOpenApiSchema({
				types: [authProblems.unauthenticated.type],
				status: HttpStatus.UNAUTHORIZED,
			}),
		},
	},
})
@Controller(ORDERS_CONTROLLER_PATH)
export class OrdersController {
	constructor(
		@Inject(CreateOrderUseCase)
		private readonly createOrderUseCase: CreateOrderUseCase,
		@Inject(ListOrdersUseCase)
		private readonly listOrdersUseCase: ListOrdersUseCase,
		@Inject(SessionAuthenticator)
		private readonly sessionAuthenticator: SessionAuthenticator,
	) {}

	@Post()
	@ApiOperation({ summary: "Submit an order" })
	@ApiBody({ schema: createOrderBodyOpenApiSchema })
	@ApiCreatedResponse({
		description: "Order submitted.",
		schema: createOrderResponseOpenApiSchema,
	})
	@ApiBadRequestResponse({
		description: "The request body is invalid.",
		content: {
			[PROBLEM_JSON_MEDIA_TYPE]: { schema: validationProblemOpenApiSchema },
		},
	})
	@ApiUnprocessableEntityResponse({
		description: "The order breaks a business rule.",
		content: {
			[PROBLEM_JSON_MEDIA_TYPE]: {
				schema: problemDetailsOpenApiSchema({
					types: Object.values(orderProblems).map(({ type }) => type),
					status: HttpStatus.UNPROCESSABLE_ENTITY,
				}),
			},
		},
	})
	async create(
		@Headers("cookie") cookieHeader: string | undefined,
		@Body(new ZodValidationPipe(createOrderRequestSchema))
		request: CreateOrderRequest,
	): Promise<CreateOrderResponseDto> {
		const customer = await this.sessionAuthenticator.requireCustomer({
			cookieHeader,
		});
		const result = await this.createOrderUseCase.execute({
			customerId: customer.id,
			lines: request.lines,
		});

		if (!result.success) {
			throw new ProblemDetailsException({
				...orderProblemByCreateOrderError[result.error.code],
				detail: result.error.message,
			});
		}

		return { order: toOrderResponseDto({ order: result.value }) };
	}

	@Get()
	@ApiOperation({ summary: "List the signed-in customer's orders" })
	@ApiOkResponse({
		description: "Orders returned.",
		schema: listOrdersResponseOpenApiSchema,
	})
	async list(
		@Headers("cookie") cookieHeader: string | undefined,
	): Promise<ListOrdersResponseDto> {
		const customer = await this.sessionAuthenticator.requireCustomer({
			cookieHeader,
		});
		const orders = await this.listOrdersUseCase.execute({
			customerId: customer.id,
		});

		return { orders: orders.map((order) => toOrderResponseDto({ order })) };
	}
}
