import { useSiteData } from '../data/useSite.js'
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
        { id: 'projects', label: 'Projects', visible: site.projects.some(p => p.published), body: <Projects open={open} /> },
        { id: 'experience', label: 'Experience', visible: site.experience.length, body: <RecordSection open={open} kind="experience" /> },
        { id: 'skills', label: 'Skills', visible: site.skills.length, body: <TechStack /> },
        { id: 'certificates', label: 'Certificates', visible: site.certificates.length, body: <RecordSection open={open} kind="certificates" /> },
        { id: 'education', label: 'Education', visible: site.education.length, body: <RecordSection open={open} kind="education" /> },
    ].filter(section => section.visible)

    return <>
        <nav className="news-navigation" aria-label="Portfolio sections">
            <a href="#home">Home</a>
            {sections.map(section => <a key={section.id} href={'#' + section.id}>{section.label}</a>)}
            <a href="#contact">Contact</a>
        </nav>
        <main id="news-main" tabIndex={-1}>
            {hasSite && <Hero />}
            {sections.map(section => <section key={section.id} id={section.id} className="news-section">
                {section.body}
            </section>)}
            {hasSite && <div className="news-snake"><Snake /></div>}
            <Contact />
        </main>
        {hasSite && <Footer sections={sections} />}
        {selected && <RecordDialog kind={selection.kind} record={selected} onClose={() => setSelection(null)} />}
    </>
}
