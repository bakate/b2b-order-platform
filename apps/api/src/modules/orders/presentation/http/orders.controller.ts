import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Headers,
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
} from "@nestjs/swagger";
import { SessionAuthenticator } from "#src/modules/auth/presentation/http/session-authenticator";
import { CreateOrderUseCase } from "#src/modules/orders/application/use-cases/create-order.use-case";
import { ListOrdersUseCase } from "#src/modules/orders/application/use-cases/list-orders.use-case";
import { createApiErrorBody } from "#src/shared/presentation/api-error";
import { apiErrorOpenApiSchema } from "#src/shared/presentation/openapi-schema";
import { ZodValidationPipe } from "#src/shared/presentation/zod-validation.pipe";
import {
	type CreateOrderRequest,
	createOrderRequestSchema,
} from "./create-order.request";
import {
	type CreateOrderResponseDto,
	type ListOrdersResponseDto,
	toOrderResponseDto,
} from "./order-response.dto";
import {
	createOrderBodyOpenApiSchema,
	createOrderResponseOpenApiSchema,
	listOrdersResponseOpenApiSchema,
} from "./orders.openapi";

@ApiTags("Orders")
@ApiUnauthorizedResponse({
	description: "Authentication is required.",
	schema: apiErrorOpenApiSchema,
})
@Controller("orders")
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
		description: "The order is invalid.",
		schema: apiErrorOpenApiSchema,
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
			throw new BadRequestException(createApiErrorBody(result.error));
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
