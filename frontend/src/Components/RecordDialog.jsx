import { useEffect, useRef } from 'react'
import { coverUrl, dateRange } from '../lib/editorialRecord.js'
import { ProjectLinks, ProjectMeta, RecordImage, Tags } from './EditorialRecord.jsx'

export default function RecordDialog({ kind, record, onClose }) {
    const ref = useRef(null)
    useEffect(() => {
        const dialog = ref.current
        const origin = document.activeElement
        const root = document.documentElement
        const overflow = root.style.overflow
        dialog.showModal()
        root.style.overflow = 'hidden'
        return () => {
            dialog.close()
            root.style.overflow = overflow
            if (origin?.isConnected) origin.focus({ preventScroll: true })
            else document.getElementById('news-main')?.focus({ preventScroll: true })
        }
    }, [])
    const title = kind === 'experience' ? record.role || record.title || record.company : record.title
    const image = coverUrl(record)
    return <dialog className="edition-dialog" ref={ref} aria-labelledby="edition-detail-title"
        onCancel={event => { event.preventDefault(); onClose() }}
        onClick={event => { if (event.target === ref.current) onClose() }}>
        <div className="edition-dialog-paper">
            <header><span className="news-label">{{ projects: 'Project details', experience: 'Experience', certificates: 'Credential preview' }[kind]}</span>
                <button type="button" onClick={onClose}>Close</button></header>
            <h2 id="edition-detail-title">{title}</h2>
            {kind === 'projects' && <>
                <ProjectMeta project={record} />
                <RecordImage src={image} alt={title + ' project cover'} className="edition-large-image" />
                <p>{record.description || record.summary}</p>
                <Tags values={record.techStack} />
                <div className="news-story-links"><ProjectLinks project={record} /></div>
            </>}
            {kind === 'experience' && <>
                <p className="news-label">{[record.company, dateRange(record), record.location].filter(Boolean).join(' · ')}</p>
                <p>{record.description}</p>
            </>}
            {kind === 'certificates' && <>
                <p>{record.issuer}</p>
                <RecordImage src={image} alt={title + (record.issuer ? ' issued by ' + record.issuer : '')} className="edition-large-image" />
            </>}
        </div>
    </dialog>
}
