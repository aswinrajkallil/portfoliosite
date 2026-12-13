export const CONTACT_EMAIL = 'hello@aswinraj.dev'

export function socialNetwork(value) {
    try {
        const url = new URL(value)
        if (url.username || url.password || !['https:', 'http:'].includes(url.protocol)) return null
        const host = url.hostname.toLowerCase()
        if (host === 'github.com' || host === 'www.github.com') return 'GitHub'
        if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'LinkedIn'
    } catch { /* Ignore missing and malformed legacy links. */ }
    return null
}

export function playerLinks(profile, settings) {
    const links = new Map()
    for (const url of [settings.socials?.github, settings.socials?.linkedin, ...(profile.socialLinks || [])]) {
        const label = socialNetwork(url)
        if (label && !links.has(label)) links.set(label, url)
    }
    return links
}
