import { describe, expect, it } from "vitest";
import { sessionOnly } from "./cookies";

describe("sessionOnly", () => {
  it("drops the lifetime so the cookie ends with the browser session", () => {
    const out = sessionOnly({ path: "/", sameSite: "lax", maxAge: 400 * 24 * 3600, expires: new Date(0) });
    expect(out).toEqual({ path: "/", sameSite: "lax" });
  });

  it("keeps deletions intact", () => {
    expect(sessionOnly({ path: "/", maxAge: 0 })).toEqual({ path: "/", maxAge: 0 });
  });

  it("passes undefined through", () => {
    expect(sessionOnly(undefined)).toBeUndefined();
  });
});
