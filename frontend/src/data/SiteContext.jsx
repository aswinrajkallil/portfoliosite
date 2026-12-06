import { useCallback, useEffect, useMemo, useState } from 'react'
import { get } from '../lib/api.js'
import { fallbackSite } from './fallback.js'
import { SiteContext } from './site-context.js'

const CACHE_KEY = 'portfolio-site-v1'
let pendingSiteRequest
let healthWarmupStarted = false

function isSitePayload(value) {
    return value !== null
        && typeof value === 'object'
        && value.settings !== null
        && typeof value.settings === 'object'
        && ['projects', 'skills', 'experience', 'education', 'certificates'].every(key => Array.isArray(value[key]))
        && value.profile !== null
        && typeof value.profile === 'object'
}

function readCache() {
    try {
        const value = JSON.parse(localStorage.getItem(CACHE_KEY))
        return isSitePayload(value) ? value : null
    } catch {
        return null
    }
}

function writeCache(value) {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(value))
    } catch {
        // Storage can be unavailable or full; the in-memory response remains usable.
    }
}

function fetchSite() {
    if (!pendingSiteRequest) {
        pendingSiteRequest = get('/api/site').finally(() => {
            pendingSiteRequest = undefined
        })
    }

    return pendingSiteRequest
}

function warmServer() {
    if (healthWarmupStarted) return
    healthWarmupStarted = true
    void get('/api/health').catch(() => {})
}

export function SiteProvider({ children }) {
    const [site, setSite] = useState(() => readCache() || fallbackSite)
    const [error, setError] = useState(null)

    const refresh = useCallback(async () => {
        try {
            const response = await fetchSite()
            if (!isSitePayload(response)) throw new Error('The site API returned an invalid response')
            writeCache(response)
            setSite(response)
            setError(null)
            return response
        } catch (requestError) {
            setError(requestError)
            return null
        }
    }, [])

    useEffect(() => {
        let active = true
        warmServer()

        void fetchSite().then(response => {
            if (!isSitePayload(response)) throw new Error('The site API returned an invalid response')
            writeCache(response)
            if (active) {
                setSite(response)
                setError(null)
            }
        }).catch(requestError => {
            if (active) setError(requestError)
        })

        return () => {
            active = false
        }
    }, [])

    const settings = useMemo(() => ({
        ...fallbackSite.settings, ...site.settings,
        socials: { ...fallbackSite.settings.socials, ...site.settings.socials },
        seo: { ...fallbackSite.settings.seo, ...site.settings.seo },
    }), [site.settings])
    useEffect(() => {
        const original = document.title
        document.title = settings.seo.title || original
        let meta
        if (settings.seo.description) {
            meta = document.createElement('meta')
            meta.name = 'description'
            meta.content = settings.seo.description
            document.head.appendChild(meta)
        }
        return () => { document.title = original; meta?.remove() }
    }, [settings.seo])
    const value = useMemo(() => ({ site: { ...site, settings }, error, refresh }), [site, settings, error, refresh])
    return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

