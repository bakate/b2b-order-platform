import { z } from "zod";

import { minimumPasswordLength } from "#src/modules/auth/domain/password-policy";

export const signUpRequestSchema = z.object({
	companyName: z.string().trim().min(1),
	email: z.email(),
	password: z.string().min(minimumPasswordLength),
});

export type SignUpRequest = z.infer<typeof signUpRequestSchema>;

export const signInRequestSchema = z.object({
	email: z.email(),
	password: z.string().min(1),
});

export type SignInRequest = z.infer<typeof signInRequestSchema>;
