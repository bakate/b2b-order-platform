type SessionCookieParams = {
	readonly cookieName: string;
	readonly sessionToken: string;
	readonly expiresAt: Date;
};

export const readSessionCookie = ({
	cookieHeader,
	cookieName,
}: {
	readonly cookieHeader: string | undefined;
	readonly cookieName: string;
}): string | null => {
	const prefix = `${cookieName}=`;
	const sessionCookie = cookieHeader
		?.split(";")
		.map((cookiePart) => cookiePart.trim())
		.find((cookiePart) => cookiePart.startsWith(prefix));

	return sessionCookie?.slice(prefix.length) || null;
};

// Session tokens are hexadecimal, so they need no cookie encoding.
export const createSessionCookie = ({
	cookieName,
	sessionToken,
	expiresAt,
}: SessionCookieParams): string =>
	[
		`${cookieName}=${sessionToken}`,
		"HttpOnly",
		"SameSite=Lax",
		"Path=/",
		`Expires=${expiresAt.toUTCString()}`,
		...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
	].join("; ");

export const createExpiredSessionCookie = ({
	cookieName,
}: {
	readonly cookieName: string;
}): string =>
	createSessionCookie({
		cookieName,
		sessionToken: "",
		expiresAt: new Date(0),
	});
