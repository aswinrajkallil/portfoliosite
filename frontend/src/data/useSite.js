import { useContext } from 'react'
import { SiteContext } from './site-context.js'

/** @returns {import('./siteTypes.js').Site} */
export function useSite() {
    const context = useContext(SiteContext)
    if (!context) throw new Error('useSite must be used inside SiteProvider')
    return context.site
}

export function useSiteData() {
    const context = useContext(SiteContext)
    if (!context) throw new Error('useSiteData must be used inside SiteProvider')
    return context
}
