import { describe, expect, it } from "vitest";

import { isDraft, PRIVACY, TERMS } from "./legalContent.js";

describe("legal pages", () => {
  it("stay marked as drafts until the operator is named and the text reviewed", () => {
    const complete = { name: "A Ltd", contactEmail: "help@example.com", jurisdiction: "Nigeria", reviewed: true };

    expect(isDraft(complete)).toBe(false);
    for (const key of Object.keys(complete)) expect(isDraft({ ...complete, [key]: "" }), key).toBe(true);
  });

  it("give every section its own anchor and some text", () => {
    for (const { sections } of [PRIVACY, TERMS]) {
      expect(new Set(sections.map(({ id }) => id)).size).toBe(sections.length);
      for (const section of sections) expect((section.paragraphs?.length ?? 0) + (section.list?.length ?? 0), section.id).toBeGreaterThan(0);
    }
  });

  it("claim no protections the product does not have", () => {
    expect(JSON.stringify([PRIVACY, TERMS])).not.toMatch(/bank-grade|256-bit|end-to-end|we guarantee|compliant/i);
  });
});
