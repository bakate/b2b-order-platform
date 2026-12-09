export type SessionCookieSettings = {
	readonly cookieName: string;
	readonly secure: boolean;
};

type SessionCookieParams = SessionCookieSettings & {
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
	secure,
	sessionToken,
	expiresAt,
}: SessionCookieParams): string =>
	[
		`${cookieName}=${sessionToken}`,
		"HttpOnly",
		"SameSite=Lax",
		"Path=/",
		`Expires=${expiresAt.toUTCString()}`,
		...(secure ? ["Secure"] : []),
	].join("; ");

export const createExpiredSessionCookie = (
	settings: SessionCookieSettings,
): string =>
	createSessionCookie({
		...settings,
		sessionToken: "",
		expiresAt: new Date(0),
	});
