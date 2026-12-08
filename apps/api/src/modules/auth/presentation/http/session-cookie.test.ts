import { describe, expect, it } from "vitest";

import { readSessionCookie } from "./session-cookie";

describe("readSessionCookie", () => {
	it.each([
		{ cookieHeader: undefined, expected: null },
		{ cookieHeader: "theme=dark", expected: null },
		{ cookieHeader: "session=", expected: null },
		{ cookieHeader: "theme=dark; session=abc123", expected: "abc123" },
		{ cookieHeader: "session=%", expected: "%" },
	])("reads $expected from $cookieHeader", ({ cookieHeader, expected }) => {
		expect(readSessionCookie({ cookieHeader, cookieName: "session" })).toBe(
			expected,
		);
	});
});
