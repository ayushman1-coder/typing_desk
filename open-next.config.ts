import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// Minimal OpenNext Cloudflare config. ISR/data-cache via R2 is optional —
// see https://opennext.js.org/cloudflare/caching when you want it.
export default defineCloudflareConfig({})
