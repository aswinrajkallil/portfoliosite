import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'
import resume from '../assets/Aswinraj_resume.pdf'

const publicationDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata',
})
const numerals = { home: 'I', projects: 'II', experience: 'III', skills: 'IV', certificates: 'V', education: 'VI', contact: 'VII' }

const subscribeToEdition = () => () => {}
const today = () => publicationDate.format(new Date())
const printedDate = () => typeof document === 'undefined' ? today() : document.querySelector('.news-meta time')?.textContent || today()

export default function NewspaperHeader() {
    const { settings } = useSite()
    const date = useSyncExternalStore(subscribeToEdition,today,printedDate)
    return <header className="news-header" id="home">
        <div className="news-meta">
            <span>Kozhikode, Kerala • Edition 2026</span>
            <time>{date}</time>
            {settings.availability === true && <span><i aria-hidden="true" />Available for work</span>}
        </div>
        <div className="news-masthead">
            <p className="news-subtitle">The Developer Portfolio • aswinraj.dev</p>
            <h1 className="news-wordmark">The Aswin Raj<span className="news-reader-only"> — MERN Stack Developer</span></h1>
            <p className="news-tagline">MERN Stack Developer — Projects, Experience &amp; Credentials</p>
        </div>
    </header>
}

export function NewspaperNavigation({ sections }) {
    const { settings } = useSite()
    const ref = useRef(null)
    const [active, setActive] = useState('home')
    const links = [{ id: 'home', label: 'Front Page' }, ...sections, { id: 'contact', label: 'Contact' }]
    const targets = links.map(link => link.id).join(' ')
    useEffect(() => {
        const nav = ref.current
        const sheet = nav.parentElement
        const elements = targets.split(' ').map(id => document.getElementById(id)).filter(Boolean)
        function update() {
            const offset = nav.offsetHeight + 8
            sheet.style.setProperty('--news-nav-offset', offset + 'px')
            const current = elements.filter(el => el.getBoundingClientRect().top <= offset + 1).at(-1)
            setActive(current?.id || 'home')
        }
        const observer = new ResizeObserver(update)
        observer.observe(nav)
        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, { passive: true })
        update()
        return () => {
            window.removeEventListener('scroll', update)
            observer.disconnect()
            window.removeEventListener('resize', update)
            sheet.style.removeProperty('--news-nav-offset')
        }
    }, [targets])
    return <nav ref={ref} className="news-navigation" aria-label="Portfolio sections">
        <div className="news-nav-links">
            {links.map(({ id, label }) => <a href={'#' + id} key={id} aria-current={active === id ? 'location' : undefined}>
                {numerals[id]}. {label}
            </a>)}
        </div>
        <a className="news-resume" href={httpUrl(settings.resumeUrl) || resume} target="_blank" rel="noopener noreferrer">Resume ↗</a>
    </nav>
}
