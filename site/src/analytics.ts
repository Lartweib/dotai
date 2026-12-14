// Cloudflare Web Analytics, the same one as every lartweib.com subdomain: one site per zone, and the beacon accepts any host
// that ends with the zone's name, so visits are told apart by the host of the page (`requestHost`), not by a token per site.
// The token is public: it is in every page that carries the beacon. The beacon is cookie-free and sets nothing in the browser.
// Only a production build carries it (`astro dev` does not), and it is a plain external script, so the CSP's script hashes
// (scripts/headers.mjs) do not cover it: static.cloudflareinsights.com is in script-src and cloudflareinsights.com in
// connect-src of public/_headers instead.
export const beacon = {
  src: 'https://static.cloudflareinsights.com/beacon.min.js',
  data: JSON.stringify({ token: '30b6dce34dbf485391e3b0b13cdfcf10' }),
}
