import { describe, expect, it } from "vitest";
import { authCookieOptions } from "./cookies";

const long = { path: "/", sameSite: "lax" as const, maxAge: 400 * 24 * 3600, expires: new Date(0) };

describe("authCookieOptions", () => {
  it("drops the lifetime when not remembered, so the cookie ends with the browser session", () => {
    expect(authCookieOptions(long, false)).toEqual({ path: "/", sameSite: "lax" });
  });

  it("keeps the lifetime when the user asked to be remembered", () => {
    expect(authCookieOptions(long, true)).toEqual(long);
  });

  it("keeps deletions intact", () => {
    expect(authCookieOptions({ path: "/", maxAge: 0 }, false)).toEqual({ path: "/", maxAge: 0 });
  });

  it("passes undefined through", () => {
    expect(authCookieOptions(undefined, false)).toBeUndefined();
  });
});
