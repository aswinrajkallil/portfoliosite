import { CONTACT_EMAIL, playerLinks } from '../../../shared/portfolio.mjs'
import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'
import resume from '../assets/Aswinraj_resume.pdf'

export default function Footer() {
    const {profile,settings} = useSite()
    const channels = playerLinks(profile,settings)
    return <footer className="arcade-footer">
        <h2>THANKS FOR PLAYING</h2>
        <p>Crafted in Kozhikode · Edition 2026</p>
        <a className="btn red" href="#start">▲ INSERT COIN / CONTINUE</a>
        <p>Tab to select · Enter to activate · FX to toggle sound and effects</p>
        <nav aria-label="Portfolio links">
            {[...channels].map(([label,url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
            <a href={'mailto:'+CONTACT_EMAIL}>Email</a>
            <a href={httpUrl(profile.resumeUrl) || httpUrl(settings.resumeUrl) || resume} target="_blank" rel="noopener noreferrer">Résumé</a>
        </nav>
        {settings.copyrightText && <small>{settings.copyrightText}</small>}
    </footer>
}
