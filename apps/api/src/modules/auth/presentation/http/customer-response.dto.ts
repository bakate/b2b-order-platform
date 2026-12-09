import type { Customer } from "#src/modules/auth/domain/customer";

export type CustomerResponseDto = {
	readonly id: string;
	readonly companyName: string;
	readonly email: string;
	readonly createdAt: string;
};

export type AuthCustomerResponseDto = {
	readonly customer: CustomerResponseDto;
};

export type AuthSessionResponseDto = {
	readonly customer: CustomerResponseDto | null;
};

export type SignOutResponseDto = {
	readonly success: true;
};

export const toCustomerResponseDto = ({
	customer,
}: {
	readonly customer: Customer;
}): CustomerResponseDto => ({
	id: customer.id,
	companyName: customer.companyName,
	email: customer.email,
	createdAt: customer.createdAt.toISOString(),
});
