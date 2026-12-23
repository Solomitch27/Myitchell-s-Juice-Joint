"use strict";
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const targets = [
    { name: "desktop", viewport: { width: 1440, height: 1000 } },
    { name: "mobile", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  ];
  let failures = 0;
  try {
    for (const target of targets) {
      const context = await browser.newContext({
        viewport: target.viewport,
        isMobile: !!target.isMobile,
        hasTouch: !!target.hasTouch
      });
      const page = await context.newPage();
      await page.goto(process.env.SITE_URL || "http://127.0.0.1:4173/", { waitUntil: "networkidle", timeout: 60000 });
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const report = {
        viewport: target.name,
        url: page.url(),
        violations: results.violations.map(v => ({
          id: v.id, impact: v.impact, description: v.description,
          help: v.help, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary }))
        })),
        passes: results.passes.length,
        incomplete: results.incomplete.length
      };
      const fs = require("node:fs");
      fs.mkdirSync("artifacts/accessibility", { recursive: true });
      fs.writeFileSync("artifacts/accessibility/" + target.name + ".json", JSON.stringify(report, null, 2));
      console.log("\n" + target.name.toUpperCase() + ": " + results.violations.length + " axe violations, " + results.passes.length + " checks passed.");
      for (const violation of results.violations) {
        console.log("[" + violation.impact + "] " + violation.id + ": " + violation.help + " (" + violation.nodes.length + " nodes)");
        for (const node of violation.nodes) console.log("  TARGET " + node.target.join(", ") + " — " + node.failureSummary);
      }
      failures += results.violations.length;
      await context.close();
    }
  } finally {
    await browser.close();
  }
  if (failures) {
    console.error("Accessibility audit found " + failures + " violation groups. See uploaded JSON artifacts.");
    process.exitCode = 1;
  } else {
    console.log("No automated WCAG A/AA violations detected in tested desktop/mobile initial views.");
  }
})();
