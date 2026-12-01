import { describe, expect, it } from "vitest";

import { firmShare } from "@/lib/landing";
import { demoLanding } from "@/lib/landing-demo";

describe("firmShare", () => {
  it("podaje udział tylko przy wystarczającej próbie", () => {
    expect(firmShare({ platform: "chatgpt", answers: 20, withFirm: 5 }, 10)).toBe(0.25);
    expect(firmShare({ platform: "chatgpt", answers: 9, withFirm: 5 }, 10)).toBeNull();
    expect(firmShare({ platform: "chatgpt", answers: 0, withFirm: 0 }, 0)).toBeNull();
  });
});

describe("demoLanding", () => {
  it("jest oznaczony jako przykładowy i ma pełne okno dni", () => {
    const d = demoLanding("2026-12-01");
    expect(d.demo).toBe(true);
    expect(d.live?.daily).toHaveLength(30);
    expect(d.live?.daily.at(-1)?.day).toBe("2026-12-01");
    expect(d.live?.total).toBe(d.live?.engines.reduce((s, e) => s + e.answers, 0));
  });
});
