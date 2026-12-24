/* Public Cloudflare Web Analytics configuration.
 * Paste the site's public beacon token below. Never place an account API key here.
 * This file is shared by the Juice Joint homepage and the Command Center.
 */
window.CF_WEB_ANALYTICS_TOKEN = '';

(function () {
  var token = window.CF_WEB_ANALYTICS_TOKEN || '';
  if (!/^[A-Za-z0-9_-]{12,128}$/.test(token)) return;
  if (document.querySelector('script[data-scc-cf-beacon]')) return;
  var beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({ token: token });
  beacon.dataset.sccCfBeacon = '1';
  document.head.appendChild(beacon);
})();
