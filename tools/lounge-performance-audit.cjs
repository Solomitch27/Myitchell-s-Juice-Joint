"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright");

const site = process.env.SITE_URL || "http://127.0.0.1:4173/";
const report = { site, capturedAt: new Date().toISOString(), profiles: [], errors: [], note: "Post-optimization browser snapshot; compare transfer size, CSS cascade complexity, and runtime behavior across revisions." };
fs.mkdirSync("artifacts", { recursive: true });

async function profile(browser, name, viewport, mobile) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  const failures = [];
  const failedRequests = [];
  const longTasks = [];
  await page.addInitScript(() => {
    window.__jjLongTasks = [];
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.__jjLongTasks.push({ startTime: Math.round(entry.startTime), duration: Math.round(entry.duration) });
      }).observe({ type: "longtask", buffered: true });
    } catch (_) {}
  });
  page.on("pageerror", error => failures.push(error.message));
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" }));

  const started = Date.now();
  await page.goto(site, { waitUntil: "load", timeout: 60000 });
  const navigation = await page.evaluate(() => {
    const entry = performance.getEntriesByType("navigation")[0];
    const paint = Object.fromEntries(performance.getEntriesByType("paint").map(x => [x.name, Math.round(x.startTime)]));
    return {
      domContentLoadedMs: Math.round(entry.domContentLoadedEventEnd),
      loadEventMs: Math.round(entry.loadEventEnd),
      responseStartMs: Math.round(entry.responseStart),
      transferBytes: entry.transferSize,
      paint
    };
  });

  const accept = page.locator("[data-jj-age-accept]");
  if (await accept.count()) await accept.click();
  await page.waitForSelector("#jj-featured-games .jj-game-card", { timeout: 30000 });
  await page.waitForTimeout(1200);

  const runtime = await page.evaluate(async () => {
    const resources = performance.getEntriesByType("resource");
    const byType = {};
    for (const item of resources) {
      const type = item.initiatorType || "other";
      const row = byType[type] || (byType[type] = { count: 0, transferBytes: 0, durationMs: 0 });
      row.count++;
      row.transferBytes += item.transferSize || 0;
      row.durationMs += item.duration || 0;
    }
    const elements = [...document.querySelectorAll("body *")];
    const expensive = elements.map(el => {
      const style = getComputedStyle(el);
      return { tag: el.tagName, id: el.id || "", className: typeof el.className === "string" ? el.className.slice(0,100) : "", backdropFilter: style.backdropFilter, backgroundAttachment: style.backgroundAttachment };
    }).filter(x => x.backdropFilter && x.backdropFilter !== "none" || x.backgroundAttachment === "fixed");
    const images = [...document.images].map(img => ({ src: img.currentSrc || img.src, complete: img.complete, naturalWidth: img.naturalWidth, loading: img.loading, decoding: img.decoding }));
    const js = resources.filter(x => /script|\.js(?:\?|$)/i.test(x.name));
    const css = resources.filter(x => /\.css(?:\?|$)/i.test(x.name));
    const cssCascade = (() => {
      const selectorCounts = new Map();
      const selectorRecords = new Map();
      const exactRuleCounts = new Map();
      const exactRuleRecords = new Map();
      const sheets = [];
      let styleRuleCount = 0;
      let importantDeclarationCount = 0;
      function visit(rules, stats, context = []) {
        for (const rule of rules) {
          if (rule.selectorText && rule.style) {
            styleRuleCount++;
            stats.styleRules++;
            const selector = rule.selectorText.replace(/\s+/g, " ").trim();
            selectorCounts.set(selector, (selectorCounts.get(selector) || 0) + 1);
            const declarations = rule.style.cssText.replace(/\s+/g, " ").trim();
            const selectorRecord = selectorRecords.get(selector) || { selector, count: 0, rules: [] };
            selectorRecord.count++;
            selectorRecord.rules.push({ context: context.join(" && "), declarations, sheet: stats.href });
            selectorRecords.set(selector, selectorRecord);
            const signature = context.join(" && ") + "|" + selector + "|" + declarations;
            exactRuleCounts.set(signature, (exactRuleCounts.get(signature) || 0) + 1);
            const record = exactRuleRecords.get(signature) || { context: context.join(" && "), selector, declarations, sheets: [] };
            record.sheets.push(stats.href);
            exactRuleRecords.set(signature, record);
            const importantCount = (rule.cssText.match(/!important/gi) || []).length;
            importantDeclarationCount += importantCount;
            stats.importantDeclarations += importantCount;
          }
          if (rule.cssRules) {
            const condition = rule.conditionText || rule.name || rule.cssText.slice(0, rule.cssText.indexOf("{")).trim();
            try { visit(rule.cssRules, stats, condition ? context.concat(condition) : context); } catch (_) {}
          }
        }
      }
      for (const sheet of document.styleSheets) {
        const stats = { href: sheet.href || "inline", styleRules: 0, importantDeclarations: 0 };
        try { visit(sheet.cssRules, stats, []); } catch (_) { stats.unreadable = true; }
        sheets.push(stats);
      }
      return {
        styleRuleCount,
        importantDeclarationCount,
        duplicateSelectorCount: [...selectorCounts.values()].filter(count => count > 1).length,
        repeatedSelectorInstances: [...selectorCounts.values()].reduce((sum, count) => sum + Math.max(0, count - 1), 0),
        duplicateSelectorExamples: [...selectorRecords.values()].filter(record => record.count > 1).sort((a,b) => b.count - a.count).slice(0, 60),
        duplicateExactRuleCount: [...exactRuleCounts.values()].filter(count => count > 1).length,
        repeatedExactRuleInstances: [...exactRuleCounts.values()].reduce((sum, count) => sum + Math.max(0, count - 1), 0),
        duplicateExactRuleExamples: [...exactRuleRecords.values()].filter(record => record.sheets.length > 1).slice(0, 40),
        sheets
      };
    })();
    const sourceCascade = await (async () => {
      const exactRuleCounts = new Map();
      const exactRuleRecords = new Map();
      const sourceSelectorRecords = new Map();
      const unreadableSources = [];
      function visitSource(rules, source, context = []) {
        for (const rule of rules) {
          if (rule.selectorText && rule.style) {
            const selector = rule.selectorText.replace(/\s+/g, " ").trim();
            const declarations = rule.style.cssText.replace(/\s+/g, " ").trim();
            const selectorRecord = sourceSelectorRecords.get(selector) || { selector, count: 0, rules: [] };
            selectorRecord.count++;
            selectorRecord.rules.push({ context: context.join(" && "), declarations, source });
            sourceSelectorRecords.set(selector, selectorRecord);
            const signature = context.join(" && ") + "|" + selector + "|" + declarations;
            exactRuleCounts.set(signature, (exactRuleCounts.get(signature) || 0) + 1);
            const record = exactRuleRecords.get(signature) || { context: context.join(" && "), selector, declarations, sources: [] };
            record.sources.push(source);
            exactRuleRecords.set(signature, record);
          }
          if (rule.cssRules) {
            const condition = rule.conditionText || rule.name || rule.cssText.slice(0, rule.cssText.indexOf("{")).trim();
            try { visitSource(rule.cssRules, source, condition ? context.concat(condition) : context); } catch (_) {}
          }
        }
      }
      function parseSource(source, text) {
        try {
          const parsed = new CSSStyleSheet();
          parsed.replaceSync(text);
          visitSource(parsed.cssRules, source, []);
        } catch (error) {
          unreadableSources.push({ source, error: error.message });
        }
      }
      for (const sheet of document.styleSheets) {
        if (sheet.href) {
          try {
            const text = await fetch(sheet.href).then(response => {
              if (!response.ok) throw new Error("HTTP " + response.status);
              return response.text();
            });
            const markers = [...text.matchAll(/\/\*\s*SOURCE:\s*([^*]+?)\s*\*\//g)];
            if (markers.length) {
              for (let i = 0; i < markers.length; i++) {
                const start = markers[i].index + markers[i][0].length;
                const end = markers[i + 1]?.index ?? text.length;
                parseSource(markers[i][1].trim(), text.slice(start, end));
              }
            } else parseSource(sheet.href, text);
          } catch (error) {
            unreadableSources.push({ source: sheet.href, error: error.message });
          }
        } else if (sheet.ownerNode?.textContent) {
          parseSource("inline", sheet.ownerNode.textContent);
        }
      }
      return {
        duplicateExactRuleCount: [...exactRuleCounts.values()].filter(count => count > 1).length,
        repeatedExactRuleInstances: [...exactRuleCounts.values()].reduce((sum, count) => sum + Math.max(0, count - 1), 0),
        duplicateExactRuleExamples: [...exactRuleRecords.values()].filter(record => record.sources.length > 1).slice(0, 40),
        duplicateSelectorExamples: [...sourceSelectorRecords.values()].filter(record => record.count > 1).sort((a,b) => b.count - a.count).slice(0, 60),
        unreadableSources
      };
    })();
    return {
      resources: { count: resources.length, totalTransferBytes: resources.reduce((n,x)=>n+(x.transferSize||0),0), byType },
      spriteAssetCheck: {
        legacyPngRequests: resources.filter(x => decodeURIComponent(x.name).includes("Opulent Gold and Purple Casino Icons.png")).length,
        optimizedWebpRequests: resources.filter(x => x.name.includes("opulent-gold-and-purple-casino-icons.webp")).length
      },
      deferredAuthCheck: {
        authModuleRequests: resources.filter(x => /supabase-auth\.js|cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/.test(x.name)).length,
        authClientInitialized: !!window.JJ_AUTH
      },
      scripts: { count: js.length, transferBytes: js.reduce((n,x)=>n+(x.transferSize||0),0), durationMs: Math.round(js.reduce((n,x)=>n+x.duration,0)) },
      stylesheets: { count: css.length, transferBytes: css.reduce((n,x)=>n+(x.transferSize||0),0), durationMs: Math.round(css.reduce((n,x)=>n+x.duration,0)) },
      cssCascade,
      sourceCascade,
      images: { count: images.length, loaded: images.filter(x=>x.complete&&x.naturalWidth>0).length, failed: images.filter(x=>x.complete&&x.naturalWidth===0).length, records: images },
      expensivePaintNodes: expensive,
      resourceDetails: resources.map(x => ({ name: x.name, initiatorType: x.initiatorType, transferBytes: x.transferSize || 0, decodedBodyBytes: x.decodedBodySize || 0, durationMs: Math.round(x.duration), startTimeMs: Math.round(x.startTime), responseEndMs: Math.round(x.responseEnd) })).sort((a,b) => b.transferBytes-a.transferBytes),
      longTasks: window.__jjLongTasks || [],
      dom: { elements: elements.length, htmlBytes: document.documentElement.outerHTML.length },
      layout: { viewportWidth: innerWidth, documentWidth: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }
    };
  });
  report.profiles.push({ name, viewport, wallClockMs: Date.now()-started, navigation, runtime, pageErrors: failures, failedRequests });
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    await profile(browser, "phone-390", { width: 390, height: 844 }, true);
    await profile(browser, "desktop-1440", { width: 1440, height: 900 }, false);
  } finally { await browser.close(); }
  fs.writeFileSync("artifacts/lounge-performance-baseline.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  for (const profile of report.profiles) {
    if (profile.runtime.spriteAssetCheck.legacyPngRequests > 0) report.errors.push(`${profile.name}: legacy 2 MB PNG sprite was requested`);
    if (profile.runtime.spriteAssetCheck.optimizedWebpRequests < 1) report.errors.push(`${profile.name}: optimized emblem sprite was not requested`);
    if (profile.runtime.deferredAuthCheck.authModuleRequests > 0 || profile.runtime.deferredAuthCheck.authClientInitialized) report.errors.push(`${profile.name}: Supabase Auth SDK loaded before the account UI was opened`);
    // Seven legacy CSSOM-equivalent duplicates are mapped to existing source sections; prevent the count from growing until their cascade is safely consolidated.\n    if (profile.runtime.sourceCascade.duplicateExactRuleCount > 7) report.errors.push(`${profile.name}: exact duplicate CSS rules exceeded the documented legacy baseline of 7`);
  }
  if (report.errors.length || report.profiles.some(x => x.pageErrors.length || x.failedRequests.length)) process.exit(1);
})().catch(error => {
  report.errors.push(error.stack || error.message);
  fs.writeFileSync("artifacts/lounge-performance-baseline.json", JSON.stringify(report, null, 2));
  console.error(error);
  process.exit(1);
});
