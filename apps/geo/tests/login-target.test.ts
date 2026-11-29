import { describe, expect, it } from "vitest";

import { loggedInTarget } from "@/lib/login-target";

describe("zalogowany na formularzu logowania", () => {
  it("idzie tam, dokąd chciał", () => {
    expect(loggedInTarget("/admin/harmonogram", true)).toBe("/admin/harmonogram");
    expect(loggedInTarget("/panel/ustawienia", false)).toBe("/panel/ustawienia");
  });
  it("bez celu: administrator na pulpit, firma na swój panel", () => {
    expect(loggedInTarget(null, true)).toBe("/admin");
    expect(loggedInTarget("/panel", true)).toBe("/admin");
    expect(loggedInTarget(undefined, false)).toBe("/panel");
  });
  it("bez pętli i bez obcych adresów", () => {
    expect(loggedInTarget("/logowanie?next=/admin", true)).toBe("/admin");
    expect(loggedInTarget("//zly.example.com", true)).toBe("/admin");
    expect(loggedInTarget("https://zly.example.com", false)).toBe("/panel");
  });
});
