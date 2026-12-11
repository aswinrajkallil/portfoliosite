import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'
import './Footer.css'

export default function Footer({ sections }) {
    const { settings } = useSite()
    const channels = { github: 'GitHub', linkedin: 'LinkedIn', instagram: 'Instagram' }
    return <footer className="news-colophon">
        <div className="colophon-heading">
            <span className="news-label">Independent Developer Edition</span>
            <a href="#home" className="news-wordmark">The Aswin Raj</a>
        </div>
        <div className="colophon-columns">
            <nav aria-label="Footer sections" className="tw-flex tw-flex-wrap tw-gap-3">
                <a href="#home">Home</a>
                {sections.map(({ id, label }) => <a key={id} href={'#' + id}>{label}</a>)}
                <a href="#contact">Contact</a>
            </nav>
            <div className="colophon-address">
                {settings.email && <a href={'mailto:' + settings.email}>{settings.email}</a>}
                <div className="tw-flex tw-flex-wrap tw-gap-3">{Object.entries(channels).map(([key,label]) =>
                    httpUrl(settings.socials[key]) && <a key={key} href={settings.socials[key]} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>
            </div>
        </div>
        <div className="colophon-credit">{[settings.footerName, settings.footerTagline, settings.copyrightText].filter(Boolean).join(' · ')}</div>
    </footer>
}
