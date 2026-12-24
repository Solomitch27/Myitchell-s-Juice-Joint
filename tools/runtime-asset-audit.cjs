"use strict";
const fs = require("node:fs");
const path = require("node:path");

const roots = ["index.html", "js", "css"];
const files = [];
for (const root of roots) {
  if (!fs.existsSync(root)) continue;
  if (fs.statSync(root).isFile()) files.push(root);
  else {
    const walk = dir => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(?:html|js|mjs|cjs|css)$/i.test(entry.name)) files.push(full);
      }
    };
    walk(root);
  }
}

const imageExt = /\.(?:png|jpe?g|webp|avif|gif|svg)(?:[?#]|$)/i;
const findings = [];
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  const patterns = [
    /(?:image|cabinet|art|poster|cover|sprite|src)\s*:\s*["'](https?:\/\/[^"']+)["']/gi,
    /url\(\s*["']?(https?:\/\/[^)"']+)["']?\s*\)/gi,
    /(?:src|href)\s*=\s*["'](https?:\/\/[^"']+)["']/gi
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const url = match[1].trim();
      if (imageExt.test(url)) findings.push({ file, url });
    }
  }
}
const unique = [...new Map(findings.map(item => [item.file + "\n" + item.url, item])).values()];
fs.mkdirSync("artifacts", { recursive: true });
const report = {
  generatedAt: new Date().toISOString(),
  scannedFiles: files.length,
  externalRuntimeImageCount: unique.length,
  externalRuntimeImages: unique
};
fs.writeFileSync("artifacts/runtime-asset-audit.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (unique.length) {
  console.error("Runtime image assets must be stored locally and versioned with the project.");
  process.exitCode = 1;
}
