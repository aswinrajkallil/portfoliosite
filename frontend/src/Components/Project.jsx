import { useState } from 'react'
import { useSite } from '../data/useSite.js'
import { selectPublicProjects } from '../data/publicProjects.js'
import { coverUrl } from '../lib/editorialRecord.js'
import { ProjectLinks, ProjectMeta, RecordImage, Tags } from './EditorialRecord.jsx'

function ProjectStory({ project, lead, open }) {
    const cover = coverUrl(project)
    return <article className={lead ? 'news-lead-story' : 'edition-story'}>
        {lead ? <div className="news-cover">
            <RecordImage src={cover} alt={project.title + ' project cover'} />
            <span className="news-cover-label">{project.featured ? 'Featured project' : 'Selected project'}</span>
            <strong aria-hidden="true">{project.title}</strong>
        </div> : <RecordImage src={cover} alt={project.title + ' project cover'} className="edition-archive-image" />}
        <div className="news-story-copy">
            <ProjectMeta project={project} />
            <h3>{project.title}</h3>
            {(project.summary || project.description) && <p>{project.summary || project.description}</p>}
            <Tags values={project.techStack} />
            <div className="news-story-links">
                <button type="button" onClick={event => open('projects', project, event.currentTarget)} aria-label={'Read details for ' + project.title}>Read details</button>
                <ProjectLinks project={project} />
            </div>
        </div>
    </article>
}

export default function Projects({ open, section }) {
    const { settings, projects } = useSite()
    const { lead, archive } = selectPublicProjects(projects)
    const [expanded, setExpanded] = useState(false)
    if (!lead) return null
    return <>
        <h2 className="news-section-title">{section.numeral}. {settings.roadmapTitle || section.label}</h2>
        {settings.roadmapDescription && <p className="news-deck">{settings.roadmapDescription}</p>}
        <ProjectStory project={lead} lead open={open} />
        {archive.length > 0 && <>
            <h3 className="edition-archive-title">Project archive</h3>
            <div className="edition-archive" id="project-archive">
                {(expanded ? archive : archive.slice(0, 3)).map(project =>
                    <ProjectStory key={project._id || project.slug} project={project} open={open} />)}
            </div>
        </>}
        {archive.length > 3 && <button className="news-expand" type="button" aria-controls="project-archive" aria-expanded={expanded}
            onClick={() => setExpanded(value => !value)}>{expanded ? 'Show less' : 'View more projects'}</button>}
    </>
}
