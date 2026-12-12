import { get } from '../lib/api.js'

let pendingSiteRequest
let healthWarmupStarted = false

/** @returns {Promise<import('../data/siteTypes.js').Site>} */
export function fetchSite() {
    if (!pendingSiteRequest) {
        pendingSiteRequest = get('/api/site').finally(() => {
            pendingSiteRequest = undefined
        })
    }

    return pendingSiteRequest
}

export function warmServer() {
    if (healthWarmupStarted) return
    healthWarmupStarted = true
    void get('/api/health').catch(() => {})
}
