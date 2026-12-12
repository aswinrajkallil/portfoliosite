import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'
import resume from '../assets/Aswinraj_resume.pdf'

export default function Footer() {
    const {profile,settings} = useSite()
    const channels = new Map()
    for (const [key,label] of Object.entries({github:'GitHub',linkedin:'LinkedIn',instagram:'Instagram'})) {
        const url = httpUrl(settings.socials[key])
        if (url) channels.set(url,label)
    }
    for (const entry of profile.socialLinks || []) {
        const url = httpUrl(entry)
        if (url && !channels.has(url)) channels.set(url,new URL(url).hostname.replace(/^www\./,''))
    }
    const email = profile.email || settings.email
    return <footer className="arcade-footer">
        <h2>THANKS FOR PLAYING</h2>
        <p>Crafted in Kozhikode · Edition 2026</p>
        <a className="btn red" href="#start">▲ INSERT COIN / CONTINUE</a>
        <p>Tab to select · Enter to activate · FX to toggle sound and effects</p>
        <nav aria-label="Portfolio links">
            {[...channels].map(([url,label]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
            {email && <a href={'mailto:'+email}>Email</a>}
            <a href={httpUrl(profile.resumeUrl) || httpUrl(settings.resumeUrl) || resume} target="_blank" rel="noopener noreferrer">Résumé</a>
        </nav>
        {settings.copyrightText && <small>{settings.copyrightText}</small>}
    </footer>
}
