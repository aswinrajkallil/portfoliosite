import { toRoman } from '../lib/toRoman.js'
import { useSiteData } from '../data/useSite.js'
import { NewspaperNavigation } from './NewspaperHeader.jsx'
import Hero from './Hero.jsx'
import TechStack from './TechStack.jsx'
import Snake from './Snake.jsx'
import Projects from './Project.jsx'
import Contact from './Contact.jsx'
import Footer from './Footer.jsx'
import RecordSection from './RecordSection.jsx'
import RecordDialog from './RecordDialog.jsx'
import { useState } from 'react'
import './Home.css'
import './EditorialSections.css'

export default function Home() {
    const { source, site } = useSiteData()
    const [selection, setSelection] = useState(null)
    const selected = selection && site[selection.kind].find(record =>
        (record._id || record.slug) === selection.id && (selection.kind !== 'projects' || record.published))
    if (selection && !selected) setSelection(null)
    function open(kind, record, trigger) {
        trigger.focus({ preventScroll: true })
        setSelection({ kind, id: record._id || record.slug })
    }
    const hasSite = source !== 'none'
    const sections = [
        { id: 'home', label: 'Front Page', visible: true },
        { id: 'projects', label: 'Projects', visible: site.projects.some(p => p.published), component: Projects },
        { id: 'experience', label: 'Experience', visible: site.experience.length, component: RecordSection },
        { id: 'skills', label: 'Skills', visible: site.skills.length, component: TechStack },
        { id: 'certificates', label: 'Certificates', visible: site.certificates.length > 0, component: RecordSection },
        { id: 'education', label: 'Education', visible: site.education.length, component: RecordSection },
        { id: 'contact', label: 'Contact', visible: true },
    ].filter(section => section.visible)
        .map((section, index) => ({ ...section, numeral: toRoman(index + 1) }))
    const content = sections.slice(1, -1)

    return <>
        <NewspaperNavigation sections={sections} />
        <main id="news-main" tabIndex={-1}>
            {hasSite && <Hero />}
            {content.map(section => <section key={section.id} id={section.id} className="news-section">
                {<section.component section={section} kind={section.id} open={open} />}
            </section>)}
            {hasSite && <div className="news-snake"><Snake /></div>}
            {<Contact section={sections.at(-1)} />}
        </main>
        {hasSite && <Footer sections={content} />}
        {selected && <RecordDialog kind={selection.kind} record={selected} onClose={() => setSelection(null)} />}
    </>
}
