import { useState } from 'react'

import { optimizedImage } from '../lib/seo.js'
import { httpUrl } from '../lib/editorialRecord.js'

export function RecordImage({ src, alt, onLoad, className }) {
    const [failed, setFailed] = useState('')
    if (!src || failed === src) return null
    return <img className={className} src={optimizedImage(src,className === 'edition-large-image' ? 1600 : 960)} alt={alt} loading="lazy"
        onLoad={onLoad} onError={() => setFailed(src)} />
}

export function Tags({ values }) {
    const tags = [...new Set((values || []).filter(value => typeof value === 'string' && value.trim()).map(value => value.trim()))]
    return tags.length > 0 && <ul className="edition-tags" aria-label="Technologies or skills">
        {tags.map(tag => <li key={tag}>{tag}</li>)}
    </ul>
}

const status = { planned: 'Planned', 'in-progress': 'In progress', completed: 'Completed' }
export function ProjectMeta({ project }) {
    const text = [project.category, project.phase, status[project.status]].filter(Boolean).join(' · ')
    return text && <p className="news-label">{text}</p>
}

export function ExternalLink({ url, children }) {
    const href = httpUrl(url)
    return href && <a href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>
}

export function ProjectLinks({ project }) {
    return <><ExternalLink url={project.liveUrl}>Live site</ExternalLink><ExternalLink url={project.githubUrl}>GitHub</ExternalLink></>
}
