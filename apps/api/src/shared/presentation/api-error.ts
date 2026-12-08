export type ApiErrorCode =
	| "CUSTOMER_ALREADY_EXISTS"
	| "EMPTY_ORDER"
	| "HTTP_ERROR"
	| "INTERNAL_SERVER_ERROR"
	| "INVALID_COMPANY_NAME"
	| "INVALID_CREDENTIALS"
	| "INVALID_EMAIL"
	| "INVALID_PASSWORD"
	| "INVALID_QUANTITY"
	| "INVALID_TODO_TITLE"
	| "MIXED_CURRENCIES"
	| "NOT_FOUND"
	| "PRODUCT_NOT_FOUND"
	| "RATE_LIMIT_EXCEEDED"
	| "UNAUTHENTICATED"
	| "VALIDATION_FAILED";

export type ApiErrorDetail = {
	readonly path?: readonly PropertyKey[];
	readonly message: string;
};

export type ApiErrorBody = {
	readonly error: {
		readonly code: ApiErrorCode;
		readonly message: string;
		readonly details?: readonly ApiErrorDetail[];
	};
};

export function createApiErrorBody({
	code,
	message,
	details,
}: {
	readonly code: ApiErrorCode;
	readonly message: string;
	readonly details?: readonly ApiErrorDetail[];
}): ApiErrorBody {
	if (details === undefined) {
		return {
			error: {
				code,
				message,
			},
		};
	}

	return {
		error: {
			code,
			message,
			details,
		},
	};
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
	if (!isRecord(value)) {
		return false;
	}

	if (!isRecord(value.error)) {
		return false;
	}

	return (
		typeof value.error.code === "string" &&
		typeof value.error.message === "string"
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}
