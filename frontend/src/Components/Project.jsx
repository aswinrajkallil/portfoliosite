import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'
import { RetroSFX } from '../utils/retroSfx.js'
import ArcadeSection from './ArcadeSection.jsx'
import { Tags } from './EditorialRecord.jsx'

function statusOf(project) {
    if (project.published === false) return 'locked'
    return {completed:'cleared', 'in-progress':'progress'}[project.status] || 'locked'
}
const labels = {cleared:'CLEARED', progress:'IN PROGRESS', locked:'LOCKED'}
const number = index => String(index + 1).padStart(2,'0')
const cardId = project => 'project-' + (project.slug || project._id)
function subscribe(callback) {
    window.addEventListener('hashchange',callback)
    return () => window.removeEventListener('hashchange',callback)
}
function closeBriefing() {
    history.replaceState(history.state,'','#projects')
    window.dispatchEvent(new Event('hashchange'))
}

function Briefing({ project, index, root }) {
    const dialog = useRef(null)
    const id = cardId(project)
    useEffect(() => {
        const opener = document.getElementById(id)
        const backdrop = dialog.current.parentElement
        const background = [...root.children].filter(el => el !== backdrop && !el.inert)
        const overflow = document.documentElement.style.overflow
        document.documentElement.style.overflow = 'hidden'
        background.forEach(el => { el.inert = true })
        dialog.current.querySelector('button').focus()
        return () => {
            background.forEach(el => { el.inert = false })
            document.documentElement.style.overflow = overflow
            if (opener?.isConnected) opener.focus({preventScroll:true})
        }
    },[id,root])
    function keydown(event) {
        if(event.key === 'Escape') { event.preventDefault(); closeBriefing(); return }
        if(event.key !== 'Tab') return
        const controls = dialog.current.querySelectorAll('button,a[href]')
        const first = controls[0], last = controls[controls.length-1]
        if(event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        if(!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    const live = httpUrl(project.liveUrl), source = httpUrl(project.githubUrl)
    return createPortal(<div className="modal-backdrop" onClick={e => { if(e.target === e.currentTarget) closeBriefing() }}>
        <div className="panel stage-briefing" role="dialog" aria-modal="true" aria-labelledby="dlg-title" ref={dialog} onKeyDown={keydown}>
            <header><span className="arcade-tag">STAGE {number(index)} · {labels[statusOf(project)]}</span>
                <button type="button" className="btn alt" aria-label="Close stage briefing" onClick={closeBriefing}>CLOSE [ESC]</button></header>
            <h3 id="dlg-title">{project.title}</h3>
            <p className="brief-description">{project.description || project.summary}</p>
            {!!project.techStack?.length && <><h4>EQUIPPED STACK</h4><Tags values={project.techStack} /></>}
            <div className="btn-row">{live && <a className="btn" href={live} target="_blank" rel="noopener noreferrer">▶ LAUNCH LIVE</a>}
                {source && <a className="btn cyan" href={source} target="_blank" rel="noopener noreferrer">{'{ } SOURCE CODE'}</a>}</div>
        </div>
    </div>,root)
}

export default function Projects() {
    const {projects} = useSite()
    const ordered = [...projects].sort((a,b) => a.order - b.order)
    const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => '')
    const index = ordered.findIndex(p => '#' + encodeURIComponent(cardId(p)) === hash)
    const grid = useRef(null)
    function navigate(event) {
        if (!event.key.startsWith('Arrow')) return
        const cards = [...grid.current.querySelectorAll('.stage-card')]
        const colCount = getComputedStyle(grid.current).gridTemplateColumns.split(' ').length
        const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-colCount,ArrowDown:colCount}[event.key]
        if (!delta) return
        event.preventDefault()
        const current = cards.indexOf(event.target)
        const next = cards[current + delta]
        if(next) { next.focus(); RetroSFX.blip() }
    }
    const root = index >= 0 ? document.getElementById('home') : null
    return <ArcadeSection id="projects" tag="STAGE SELECT" title="SHIPPED PROJECTS" empty={!ordered.length}
        count={'CLEARED ' + ordered.filter(p => statusOf(p) === 'cleared').length + ' / ' + ordered.length}>
        <div className="stages" ref={grid} onKeyDown={navigate}>{ordered.map((project,i) => {
            const status = statusOf(project), id = cardId(project)
            return <button type="button" id={id} aria-label={project.title + ' — ' + labels[status] + ', open stage briefing'} key={id} className={'stage-card panel '+status} aria-haspopup="dialog"
                onClick={() => { window.location.hash = encodeURIComponent(id) }}>
                {project.featured && <span className="ribbon">FEATURED</span>}
                <span className="arcade-tag">STAGE {number(i)}</span><h3>{project.title}</h3><p>{project.summary}</p>
                <span className="stage-status">{labels[status]}</span><span className="stage-pointer blink" aria-hidden="true">▶</span>
            </button>
        })}</div>
        {root && <Briefing key={cardId(ordered[index])} root={root} project={ordered[index]} index={index} />}
    </ArcadeSection>
}
