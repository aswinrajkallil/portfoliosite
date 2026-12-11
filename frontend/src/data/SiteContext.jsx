import { useCallback, useEffect, useMemo, useState } from 'react'
import { get } from '../lib/api.js'
import { SiteContext } from './site-context.js'

const CACHE_KEY = 'portfolio-site-v1'
const emptySite = { settings: {}, profile: {}, projects: [], skills: [], experience: [], certificates: [], education: [] }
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
    const [snapshot, setSnapshot] = useState(() => {
        const cached = readCache()
        return cached ? { site: cached, source: 'cache' } : { site: emptySite, source: 'none' }
    })
    const { site, source } = snapshot
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const refresh = useCallback(async () => {
        setLoading(true)
        try {
            const response = await fetchSite()
            if (!isSitePayload(response)) throw new Error('The site API returned an invalid response')
            writeCache(response)
            setSnapshot({ site: response, source: 'api' })
            setError(null)
            return response
        } catch (requestError) {
            setError(requestError)
            return null
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        let active = true
        warmServer()

        void fetchSite().then(response => {
            if (!isSitePayload(response)) throw new Error('The site API returned an invalid response')
            writeCache(response)
            if (active) {
                setSnapshot({ site: response, source: 'api' })
                setError(null)
            }
        }).catch(requestError => {
            if (active) setError(requestError)
        }).finally(() => { if (active) setLoading(false) })

        return () => {
            active = false
        }
    }, [])

    const settings = useMemo(() => ({
        ...site.settings,
        socials: site.settings.socials || {},
        seo: site.settings.seo || {},
    }), [site.settings])
    useEffect(() => {
        const original = document.title
        document.title = settings.seo.title || original
        const meta = document.querySelector('meta[name="description"]')
        const originalDescription = meta?.content
        if (meta && settings.seo.description) meta.content = settings.seo.description
        return () => {
            document.title = original
            if (meta) meta.content = originalDescription
        }
    }, [settings.seo])
    const value = useMemo(() => ({ site: { ...site, settings }, source, loading, error, refresh }), [site, settings, source, loading, error, refresh])
    return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

