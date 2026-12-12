import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSite } from '../data/useSite.js'
import { recordDate, httpUrl } from '../lib/editorialRecord.js'
import { Tags } from './EditorialRecord.jsx'
import ArcadeSection from './ArcadeSection.jsx'

export function Quests() {
    const {experience} = useSite()
    return <ArcadeSection id="experience" tag="QUEST LOG" title="EXPERIENCE" empty={!experience.length}>
        <div className="arcade-list">{experience.map((job,i) => {
            const active = job.current ?? job.active ?? false
            const dates = [recordDate(job.startDate),active ? 'Present' : recordDate(job.endDate)].filter(Boolean).join(' – ')
            const objectives = Array.isArray(job.objectives) && job.objectives.length ? job.objectives :
                (job.description || '').split(/\r?\n/).map(line => line.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean)
            return <article className="quest panel" key={job._id || i}>
                <div className="record-side"><p>{dates.toUpperCase()}</p><span className={'qstate '+(active?'active':'complete')}>{active?'ACTIVE':'COMPLETED'}</span></div>
                <div><h3>{job.company}</h3><p className="subtitle">{[job.role,job.location].filter(Boolean).join(' · ')}</p>
                    {!!objectives.length && <><h4>OBJECTIVES</h4><ul className="objectives">{objectives.map((item,j) => <li key={j}>{item}</li>)}</ul></>}
                    {!!job.techStack?.length && <><h4>EQUIPPED</h4><Tags values={job.techStack} /></>}
                </div>
            </article>
        })}</div>
    </ArcadeSection>
}

export function Trophies() {
    const {certificates} = useSite()
    const records = certificates.filter(c => c.published !== false)
    const [selection,setSelection] = useState(null)
    const trophy = selection && records.find(c => (c._id || c.title) === selection.id)
    useEffect(() => {
        if(!selection) return
        const timer = setTimeout(() => setSelection(null),4500)
        return () => clearTimeout(timer)
    },[selection])
    const url = trophy && (httpUrl(trophy.archiveUrl) || httpUrl(trophy.verificationUrl) || httpUrl(trophy.coverImage?.url))
    return <ArcadeSection id="certificates" tag="TROPHY SHELF" title="CERTIFICATIONS" empty={!records.length}
        count={'ACHIEVEMENTS '+records.length+' / '+records.length}>
        <div className="inv">{records.map(cert => <button type="button" className="trophy panel" aria-label={cert.title + ', view achievement'} key={cert._id || cert.title}
            onClick={() => setSelection({id:cert._id || cert.title})}>
            <svg viewBox="0 0 16 16" width="48" height="48" aria-hidden="true" shapeRendering="crispEdges">
                <path fill="var(--red)" d="M4 8h4v7l-2-2-2 2zm4 0h4v7l-2-2-2 2z" />
                <path fill="var(--yellow)" d="M5 1h6v2h2v6h-2v2H5V9H3V3h2z" />
                <path fill="var(--panel)" d="M7 3h2v2h2v2H9v2H7V7H5V5h2z" />
            </svg>
            <span className="type">{cert.type || 'CERTIFICATE'}</span><h3>{cert.title}</h3><p>{cert.issuer}</p>
            <p className="unlocked">UNLOCKED{recordDate(cert.issueDate) && ': '+recordDate(cert.issueDate).toUpperCase()}</p>
        </button>)}</div>
        {trophy && createPortal(<aside className="toast panel" role="status"><strong>ACHIEVEMENT UNLOCKED</strong>
            <p>{trophy.title} · {trophy.issuer}</p>
            {url && <a href={url} target="_blank" rel="noopener noreferrer">VIEW ARCHIVE ↗</a>}
        </aside>,document.getElementById('home'))}
    </ArcadeSection>
}

export function SaveFile() {
    const {education} = useSite()
    return <ArcadeSection id="education" tag="SAVE FILE" title="EDUCATION" empty={!education.length}>
        <div className="arcade-list">{education.map((entry,i) => {
            const year = entry.graduationYear || recordDate(entry.endDate).split(' ').at(-1)
            return <article className="panel save" key={entry._id || i}>
                <div className="record-side"><span>SLOT {String(i+1).padStart(2,'0')}</span>
                    <p>{[entry.status || (entry.current ? 'ACTIVE' : ''),year].filter(Boolean).join(' · ')}</p></div>
                <div><h3>{entry.institution}</h3><p className="subtitle">{[...new Set([entry.degree,entry.course,entry.field,entry.affiliation].filter(Boolean))].join(' · ')}</p>
                    {entry.description && <p>{entry.description}</p>}</div>
            </article>
        })}</div>
    </ArcadeSection>
}
