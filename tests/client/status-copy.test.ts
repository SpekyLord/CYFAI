import { describe, expect, it } from "vitest";
import { DASHBOARD_STATES, VERIFICATION_STATES } from "@/contracts/states";
import { DASHBOARD_STATUS, VERIFICATION_STATUS } from "@/components/ui/status";

// PRD §J: status is never shown by colour alone, and nothing says paid/distributed/refunded before verification.
const FORBIDDEN = /\b(paid|distributed|refunded)\b/i;
const VERIFIED_DASHBOARD = new Set(["verified_distribution"]);
const VERIFIED_EVIDENCE = new Set(["verified"]);

describe("status pills", () => {
  it.each(DASHBOARD_STATES)("dashboard state %s has an icon and honest text", (state) => {
    const look = DASHBOARD_STATUS[state];
    expect(look.Icon).toBeTruthy();
    expect(look.text.trim()).not.toBe("");
    expect(look.text).not.toMatch(FORBIDDEN);
    if (!VERIFIED_DASHBOARD.has(state)) expect(look.text).not.toMatch(/verified/i);
  });

  it.each(VERIFICATION_STATES)("verification state %s has an icon and honest text", (state) => {
    const look = VERIFICATION_STATUS[state];
    expect(look.Icon).toBeTruthy();
    expect(look.text.trim()).not.toBe("");
    expect(look.text).not.toMatch(FORBIDDEN);
    if (!VERIFIED_EVIDENCE.has(state)) expect(look.text).not.toMatch(/verified/i);
  });

  it("only the verified states use the ok tone", () => {
    const okDashboard = DASHBOARD_STATES.filter((s) => DASHBOARD_STATUS[s].tone === "ok");
    const okEvidence = VERIFICATION_STATES.filter((s) => VERIFICATION_STATUS[s].tone === "ok");
    expect(okDashboard).toEqual(["verified_distribution"]);
    expect(okEvidence).toEqual(["verified"]);
  });
});
