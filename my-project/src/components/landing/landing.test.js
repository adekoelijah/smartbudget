import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as content from "./content.js";
import { ICONS } from "./icons.js";
import { exampleLedger, readTour } from "./landingView.js";

const publicFile = (url) => path.resolve(import.meta.dirname, "../../../public", url.slice(1));

describe("landing page", () => {
  it("shows screenshots and a video that exist", () => {
    const files = [...content.TOUR.flatMap(({ image, phoneImage }) => [image, phoneImage]), content.VIDEO.src, content.VIDEO.poster];
    expect(content.TOUR.map(({ id }) => id)).toContain("reports");

    for (const url of files) expect(fs.existsSync(publicFile(url)), url).toBe(true);
  });

  // The page once advertised figures, endorsements and protections that did not exist.
  it("makes none of the claims the product cannot back up", () => {
    const text = JSON.stringify(content);

    expect(text).not.toMatch(/bank-grade|256-bit|\bAI\b|fraud|99\.9|testimonial|trusted by|guarantee|automated saving/i);
  });

  it("has an icon for every entry that names one", () => {
    for (const { icon } of [...content.FACTS, ...content.TOOLS, ...content.SECURITY]) expect(ICONS[icon], icon).toBeTruthy();
  });

  it("adds up the worked example", () => {
    const rows = exampleLedger({ income: 100.3, expenses: 0.1, setAside: 0.2 });

    expect(rows.map(({ amount }) => amount)).toEqual([100.3, -0.1, 100.2, -0.2, 100]);
  });

  it("opens the product screen named in the address", () => {
    expect(readTour(new URLSearchParams("screen=budgets"), content.TOUR).id).toBe("budgets");
    expect(readTour(new URLSearchParams("screen=nope"), content.TOUR).id).toBe(content.TOUR[0].id);
  });
});
