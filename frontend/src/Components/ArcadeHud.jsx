import { useEffect, useRef, useState } from 'react'

const stages = [['start','START'], ['projects','STAGES'], ['experience','QUESTS'], ['skills','GEAR'],
    ['certificates','TROPHIES'], ['education','SAVE'], ['contact','CONTACT']]

export default function ArcadeHud({ fx, toggle }) {
    const header = useRef(null)
    const [stage, setStage] = useState(1)
    const bar = useRef(null)
    useEffect(() => {
        const hud = header.current
        const root = hud.closest('.portfolio-public')
        function update() {
            const offset = hud.offsetHeight + 12
            root.style.setProperty('--astro-scroll-offset', offset + 'px')
            const range = document.documentElement.scrollHeight - window.innerHeight
            const ratio = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
            bar.current.style.width = (ratio * 100) + '%'
            let current = 1
            stages.forEach(([id], index) => {
                const section = document.getElementById(id)
                if (section && section.getBoundingClientRect().top <= offset) current = index + 1
            })
            setStage(ratio >= .999 ? 7 : current)
        }
        const observer = new ResizeObserver(update)
        observer.observe(root)
        observer.observe(hud)
        window.addEventListener('scroll', update, { passive: true })
        update()
        return () => { observer.disconnect(); window.removeEventListener('scroll', update) }
    }, [])
    return <header className="hud" ref={header}>
        <a className="player" href="#start">1UP · ASWINRAJ.DEV</a>
        <nav aria-label="Arcade stages">{stages.map(([id,label], i) =>
            <a key={id} href={'#' + id} aria-current={stage === i + 1 ? 'location' : undefined}>{label}</a>)}</nav>
        <span className="stage-counter">STAGE {stage}/7</span>
        <button className="btn alt" data-fx-toggle="" aria-pressed={fx} onClick={toggle}>FX: {fx ? 'ON' : 'OFF'}</button>
        <div className="stage-track" aria-hidden="true"><i ref={bar} /></div>
    </header>
}
