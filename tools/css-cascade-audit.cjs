"use strict";
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync("index.html", "utf8");
const stylesheets = [...html.matchAll(/href=["'](css\/[^"']+\.css)(?:\?[^"']*)?["']/g)].map(m => m[1]);
const records = [];
const selectorMap = new Map();
let totalImportant = 0;
let totalMedia = 0;

for (const file of stylesheets) {
  const source = fs.readFileSync(file, "utf8");
  const lines = source.split(/\r?\n/);
  const important = (source.match(/!important\b/g) || []).length;
  const media = (source.match(/@media\b/g) || []).length;
  totalImportant += important;
  totalMedia += media;
  records.push({ file, lines: lines.length, important, media });

  let depth = 0;
  let inComment = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes("/*")) inComment = true;
    const open = line.indexOf("{");
    if (open >= 0 && depth === 0 && !line.trim().startsWith("@")) {
      const selector = line.slice(0, open).trim();
      if (selector && !selector.startsWith("/*") && selector.length < 180) {
        const list = selectorMap.get(selector) || [];
        list.push({ file, line: i + 1 });
        selectorMap.set(selector, list);
      }
    }
    for (const ch of line) {
      if (ch === "{") depth++;
      if (ch === "}") depth = Math.max(0, depth - 1);
    }
    if (line.includes("*/")) inComment = false;
    if (inComment && depth === 0) continue;
  }
}

const duplicates = [...selectorMap.entries()]
  .filter(([, occurrences]) => occurrences.length > 1)
  .map(([selector, occurrences]) => ({ selector, count: occurrences.length, occurrences }))
  .sort((a, b) => b.count - a.count || a.selector.localeCompare(b.selector));

const report = {
  generatedAt: new Date().toISOString(),
  stylesheetCount: stylesheets.length,
  totalImportantDeclarations: totalImportant,
  totalMediaQueries: totalMedia,
  repeatedSelectorCount: duplicates.length,
  stylesheets: records,
  repeatedSelectors: duplicates
};
fs.mkdirSync("artifacts", { recursive: true });
fs.writeFileSync("artifacts/css-cascade-audit.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  stylesheetCount: report.stylesheetCount,
  totalImportantDeclarations: report.totalImportantDeclarations,
  totalMediaQueries: report.totalMediaQueries,
  repeatedSelectorCount: report.repeatedSelectorCount,
  mostRepeated: duplicates.slice(0, 12)
}, null, 2));
