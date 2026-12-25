/**
 * Forge 27 in-house browser engine.
 *
 * Cloudflare Browser Run supplies the remote Chromium process; Forge owns
 * navigation policy, hostname pinning, read-only extraction, quotas, and audit.
 * This module intentionally refuses to launch until a separate egress control
 * has been verified and explicitly attested in a Worker secret.
 */
export const FORGE_BROWSER_MAX_RUN_MS = 12000;
export const FORGE_BROWSER_DAILY_MS_LIMIT = 60000;
export const FORGE_BROWSER_MAX_PAGE_BYTES = 1_500_000;
export const FORGE_BROWSER_FETCH_TIMEOUT_MS = 8000;
const DNS_JSON = "https://cloudflare-dns.com/dns-query";

export function isForgeBrowserEnabled(env) {
  return env?.FORGE_BROWSER_ENABLED === "true" &&
    env?.FORGE_BROWSER_EGRESS_GUARD === "verified" &&
    !!env?.FORGE_BROWSER;
}

function validIPv4(address) {
  const parts = String(address).split(".");
  if (parts.length !== 4) return false;
  const octets = parts.map(Number);
  if (octets.some((value, index) => !/^(0|[1-9]\d{0,2})$/.test(parts[index]) || value < 0 || value > 255)) return false;
  const [a,b] = octets;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 0 || b === 168)) return false;
  if (a === 192 && b === 0 && octets[2] === 2) return false;
  if (a === 192 && b === 88 && octets[2] === 99) return false;
  if (a === 198 && (b === 18 || b === 19 || b === 51 && octets[2] === 100)) return false;
  if (a === 203 && b === 0 && octets[2] === 113) return false;
  if (a === 255) return false;
  return true;
}

function parseIPv6(address) {
  const value = String(address).toLowerCase().split("%")[0];
  if (!value.includes(":") || value.includes(".")) return null;
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if ([...left, ...right].some(group => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
  return [...left.map(x => parseInt(x,16)), ...Array(missing).fill(0), ...right.map(x => parseInt(x,16))];
}

function validIPv6(address) {
  const groups = parseIPv6(address);
  if (!groups) return false;
  const first = groups[0];
  // Only global unicast (2000::/3); blocks unspecified, loopback, link-local,
  // unique-local, multicast, IPv4-mapped, and other special-use ranges.
  if ((first & 0xe000) !== 0x2000) return false;
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return false; // documentation
  if (groups[0] === 0x2001 && groups[1] === 0) return false; // Teredo / transition
  if (groups[0] === 0x2002) return false; // 6to4
  return true;
}

function isPublicAddress(address, type) {
  if (type === 1) return validIPv4(address);
  if (type === 28) return validIPv6(address);
  return false;
}

async function readBoundedText(response, maxBytes) {
  const declaredLength = Number(response.headers?.get("content-length") || 0);
  if (declaredLength > maxBytes) throw new Error("The public page is larger than Forge Browser's 1.5 MB inspection limit.");
  if (!response.body?.getReader) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error("The public page is larger than Forge Browser's 1.5 MB inspection limit.");
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error("The public page is larger than Forge Browser's 1.5 MB inspection limit.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock?.();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(bytes);
}

/**
 * Fetch untrusted page content through the Workers runtime, not Chromium.
 * Cloudflare's deployed global fetch blocks private/reserved IP destinations.
 * Redirects are rejected so a public URL cannot redirect the fetch elsewhere.
 */
export async function fetchPublicForgePage(url, fetcher = fetch) {
  let response;
  try {
    response = await fetcher(url, {
      method: "GET",
      redirect: "error",
      headers: { Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(FORGE_BROWSER_FETCH_TIMEOUT_MS)
    });
  } catch {
    throw new Error("The public-page fetch failed or attempted a redirect; Forge Browser blocks redirects.");
  }
  if (!response?.ok) throw new Error("The public page could not be fetched safely (HTTP " + Number(response?.status || 0) + ").");
  const contentType = String(response.headers?.get("content-type") || "").toLowerCase();
  if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
    throw new Error("Forge Browser only inspects HTML pages; this target returned a different content type.");
  }
  const html = await readBoundedText(response, FORGE_BROWSER_MAX_PAGE_BYTES);
  if (!html.trim()) throw new Error("The public page returned an empty HTML document.");
  return { html, status: response.status, contentType };
}

export function validateForgeBrowserTarget(value) {
  let url;
  try { url = new URL(String(value || "")); }
  catch { throw new Error("Enter a valid public HTTPS URL."); }
  if (url.protocol !== "https:") throw new Error("Forge Browser only supports HTTPS targets.");
  if (url.username || url.password) throw new Error("URLs containing usernames or passwords are not allowed.");
  if (url.port && url.port !== "443") throw new Error("Forge Browser only supports the default HTTPS port.");
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!hostname || hostname.length > 253 || hostname.startsWith("[") || hostname.includes(":")) throw new Error("IP-literal and invalid hostnames are blocked.");
  if (!hostname.includes(".") || hostname === "localhost" || /\.(localhost|local|internal|lan|home|test|invalid|example)$/i.test(hostname)) {
    throw new Error("Local, private, and reserved hostnames are blocked.");
  }
  if (/^\d+(?:\.\d+){0,3}$/.test(hostname)) throw new Error("IP-address targets are not allowed.");
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(hostname)) {
    throw new Error("The target hostname is invalid.");
  }
  url.hash = "";
  return { url: url.toString(), hostname };
}

export async function resolvePublicHostname(hostname, fetcher = fetch) {
  const answers = [];
  for (const type of ["A", "AAAA"]) {
    const endpoint = DNS_JSON + "?name=" + encodeURIComponent(hostname) + "&type=" + type;
    let response;
    try {
      response = await fetcher(endpoint, {
        method: "GET",
        redirect: "error",
        headers: { Accept: "application/dns-json" },
        signal: AbortSignal.timeout(3000)
      });
    } catch {
      throw new Error("The public DNS safety check timed out or attempted a redirect; browser access is blocked.");
    }
    if (!response.ok) throw new Error("The public DNS safety check failed; browser access is blocked.");
    const contentType = String(response.headers?.get("content-type") || "").toLowerCase();
    if (!contentType.includes("application/dns-json") && !contentType.includes("application/json")) {
      throw new Error("The public DNS safety check returned an unexpected response; browser access is blocked.");
    }
    let data;
    try { data = await response.json(); }
    catch { throw new Error("The public DNS safety check returned invalid data; browser access is blocked."); }
    if (data.Status !== 0) throw new Error("The target hostname did not resolve cleanly; browser access is blocked.");
    for (const answer of data.Answer || []) {
      if (answer.type === 1 || answer.type === 28) answers.push({ type: answer.type, address: answer.data });
    }
  }
  if (!answers.length) throw new Error("The target hostname has no public A or AAAA address.");
  if (answers.some(item => !isPublicAddress(item.address, item.type))) {
    throw new Error("The target hostname resolves to a private, reserved, or non-public address; browser access is blocked.");
  }
  return answers;
}

export async function runForgeBrowserResearch(env, args, agentId = "owner", adapters = {}) {
  if (!isForgeBrowserEnabled(env)) {
    throw new Error("Forge Browser is disabled. It requires the Browser Run binding, the owner enable flag, and independently verified network-egress protections.");
  }
  const target = validateForgeBrowserTarget(args?.url);
  const focus = typeof args?.focus === "string" ? args.focus.trim().slice(0, 300) : "";
  await (adapters.resolvePublicHostname || resolvePublicHostname)(target.hostname);

  const startedAt = Date.now();
  const lockToken = crypto.randomUUID();
  let lockAcquired = false;
  let status = "failed", report = null, puppeteerBrowser = null;
  let timedOut = false, timeoutHandle = null, browserTaskSettled = false, browserTaskStarted = false;
  try {
    const lock = await env.CC_DB.prepare(
      "INSERT INTO cc_browser_run_locks(lock_key,lock_token,locked_until) VALUES('global',?,?) ON CONFLICT(lock_key) DO UPDATE SET lock_token=excluded.lock_token,locked_until=excluded.locked_until WHERE cc_browser_run_locks.locked_until < ?"
    ).bind(lockToken, startedAt + 30000, startedAt).run();
    if (!Number(lock?.meta?.changes)) throw new Error("Forge Browser is already running another session. Only one browser session is allowed at a time.");
    lockAcquired = true;

    const day = new Date().toISOString().slice(0,10);
    const usage = await env.CC_DB.prepare(
      "SELECT COALESCE(SUM(duration_ms),0) AS total FROM cc_browser_runs WHERE created_at >= ?"
    ).bind(day + "T00:00:00.000Z").first();
    const usedMs = Number(usage?.total) || 0;
    if (usedMs + FORGE_BROWSER_MAX_RUN_MS > FORGE_BROWSER_DAILY_MS_LIMIT) {
      throw new Error("Forge Browser's daily 60-second browser-time budget is too low to safely start another full-length run.");
    }

    const sourcePage = await (adapters.fetchPublicPage || fetchPublicForgePage)(target.url, adapters.fetch || fetch);

    const browserTask = async () => {
      const module = adapters.loadPuppeteer
        ? await adapters.loadPuppeteer()
        : await import("@cloudflare/puppeteer");
      const puppeteer = module.default || module;
      if (timedOut) throw new Error("Forge Browser reached its maximum session window before browser acquisition.");
      const sessionLimits = await puppeteer.limits();
      const activeSessions = Array.isArray(sessionLimits?.activeSessions) ? sessionLimits.activeSessions : null;
      if (
        !activeSessions ||
        activeSessions.length > 0 ||
        Number(sessionLimits.allowedBrowserAcquisitions) < 1 ||
        Number(sessionLimits.timeUntilNextAllowedBrowserAcquisition) > 0
      ) {
        throw new Error("Cloudflare Browser Run reports an active session, an acquisition rate limit, or no available browser-acquisition slot. Forge will not open another browser.");
      }
      const opened = await puppeteer.launch(env.FORGE_BROWSER, {
        keep_alive: FORGE_BROWSER_MAX_RUN_MS,
        guardrails: { allowedDomains: [] }
      });
      if (timedOut) {
        await opened.close().catch(() => {});
        throw new Error("Forge Browser reached its maximum session window.");
      }
      puppeteerBrowser = opened;
      const page = await puppeteerBrowser.newPage();
      page.setDefaultNavigationTimeout(10000);
      page.setDefaultTimeout(3000);
      await page.setJavaScriptEnabled(false);
      await page.setRequestInterception(true);
      // Chromium has no direct network access. All remote bytes were fetched
      // by the Worker runtime, whose egress layer blocks private/reserved IPs.
      // Empty Browser Run guardrails provide a second deny-all HTTP/HTTPS policy.
      page.on("request", request => request.abort("blockedbyclient").catch(() => {}));
      page.on("popup", popup => popup.close().catch(() => {}));
      const escapedBase = target.url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
      const baseTag = '<base href="' + escapedBase + '">';
      const sourceHtml = /<head\b[^>]*>/i.test(sourcePage.html)
        ? sourcePage.html.replace(/<head\b[^>]*>/i, match => match + baseTag)
        : '<head>' + baseTag + '</head>' + sourcePage.html;
      await page.setContent(sourceHtml, { waitUntil: "domcontentloaded", timeout: 10000 });
      const raw = await page.evaluate(() => JSON.stringify({
        title: document.title || "",
        description: document.querySelector('meta[name="description"]')?.content || "",
        headings: Array.from(document.querySelectorAll("h1,h2,h3")).slice(0,35).map(node => (node.innerText || node.textContent || "").trim()).filter(Boolean),
        text: (document.body?.innerText || "").replace(/\s+/g," ").trim().slice(0,10000),
        links: Array.from(document.querySelectorAll("a[href]")).slice(0,80).map(node => ({ text: (node.innerText || node.textContent || "").trim().slice(0,160), href: node.href })).filter(item => item.text && item.href)
      }));
      report = JSON.parse(raw || "{}");
      report.url = target.url;
      report.final_url = target.url;
      report.http_status = sourcePage.status;
      report.focus = focus;
      report.links = (report.links || []).filter(link => {
        try { return new URL(link.href).hostname.toLowerCase().replace(/\.$/,"") === target.hostname; }
        catch { return false; }
      }).slice(0,25);
      return {
        status: "completed",
        hostname: target.hostname,
        http_status: report.http_status,
        title: report.title,
        description: report.description,
        headings: report.headings,
        text: report.text,
        same_host_links: report.links,
        focus,
        warning: "Read-only static-page inspection. The Worker fetches HTML with redirects disabled and Cloudflare public-IP egress protections; Chromium receives only the fetched document, has JavaScript disabled, and cannot make HTTP or HTTPS requests. Forms, clicks, downloads, popups, and redirects are not followed."
      };
    };
    const timeoutPromise = new Promise((_, reject) => {
      timeoutHandle = setTimeout(() => {
        timedOut = true;
        if (puppeteerBrowser) puppeteerBrowser.close().catch(() => {});
        reject(new Error("Forge Browser reached its 12-second session window."));
      }, FORGE_BROWSER_MAX_RUN_MS);
    });
    browserTaskStarted = true;
    const browserWork = browserTask().finally(() => { browserTaskSettled = true; });
    const result = await Promise.race([browserWork, timeoutPromise]);
    clearTimeout(timeoutHandle);
    status = "completed";
    return result;
  } catch (error) {
    status = "failed";
    throw error;
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    const duration = Math.max(0, Date.now() - startedAt);
    if (puppeteerBrowser) await puppeteerBrowser.close().catch(() => {});
    if (lockAcquired) {
      await env.CC_DB.prepare(
        "INSERT INTO cc_browser_runs(agent_id,hostname,status,duration_ms,summary) VALUES(?,?,?,?,?)"
      ).bind(
        String(agentId || "owner").slice(0,24),
        target.hostname,
        status,
        duration,
        status === "completed" ? String(report?.title || "Page inspected").slice(0,240) : "Browser task failed"
      ).run();
      if (!browserTaskStarted || browserTaskSettled) {
        await env.CC_DB.prepare("DELETE FROM cc_browser_run_locks WHERE lock_key='global' AND lock_token=?").bind(lockToken).run();
      }
      await env.CC_DB.prepare(
        "INSERT INTO cc_activity(event_type,agent_id,summary) VALUES(?,?,?)"
      ).bind(
        status === "completed" ? "browser-research" : "browser-research-failed",
        String(agentId || "owner").slice(0,24),
        "Forge Browser " + status + " for " + target.hostname + " (" + duration + " ms)."
      ).run();
    }
  }
}
