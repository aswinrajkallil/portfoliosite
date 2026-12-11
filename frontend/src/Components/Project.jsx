import { useState } from 'react'
import { useSite } from '../data/useSite.js'
import { selectPublicProjects } from '../data/publicProjects.js'

const labels = { planned: 'Planned', 'in-progress': 'In Progress', completed: 'Completed' }

function ProjectStory({ project, lead = false }) {
    const [failedCover, setFailedCover] = useState('')
    const cover = project.coverImage?.url
    return <article className={lead ? 'news-lead-story' : 'news-archive-story'}>
        {lead && <div className="news-cover">
            {cover && cover !== failedCover && <img src={cover} alt="" onError={() => setFailedCover(cover)} />}
            <span className="news-cover-label">{project.featured ? 'Featured project' : 'Selected project'}</span>
            <strong aria-hidden="true">{project.title}</strong>
        </div>}
        <div className="news-story-copy">
            <p className="news-label">{[project.category, project.phase, labels[project.status]].filter(Boolean).join(' · ')}</p>
            <h3>{project.title}</h3>
            <p>{project.summary || project.description}</p>
            <div className="news-story-links">
                {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noreferrer">Live site ↗</a>}
                {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer">Source code ↗</a>}
            </div>
        </div>
    </article>
}

export default function Projects() {
    const { settings, projects } = useSite()
    const { lead, archive } = selectPublicProjects(projects)
    const [expanded, setExpanded] = useState(false)
    if (!lead) return null
    return <>
        <h2 className="news-section-title">{settings.roadmapTitle || 'Projects'}</h2>
        {settings.roadmapDescription && <p className="news-deck">{settings.roadmapDescription}</p>}
        <ProjectStory key={lead._id || lead.slug} project={lead} lead />
        {archive.length > 0 && <div className="news-columns news-archive">
            {(expanded ? archive : archive.slice(0, 3)).map(project =>
                <ProjectStory key={project._id || project.slug} project={project} />)}
        </div>}
        {archive.length > 3 && <button className="news-expand" type="button" aria-expanded={expanded}
            onClick={() => setExpanded(value => !value)}>{expanded ? 'Show less' : 'View more projects'}</button>}
    </>
}
