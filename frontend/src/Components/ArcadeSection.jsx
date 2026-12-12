import { useSiteData } from '../data/useSite.js'

export default function ArcadeSection({ id, tag, title, count, empty, children }) {
    const {source,loading} = useSiteData()
    return <section id={id} className="game-section" aria-labelledby={id+'-title'}>
        <header><div><p className="arcade-tag">▸ {tag}</p><h2 id={id+'-title'}>{title}</h2></div>
            {count && <p className="game-count">{count}</p>}</header>
        <div className="game-records">{empty ? source === 'none' && loading ? <div data-placeholder={id} aria-hidden="true" /> :
            <p>{source === 'none' ? 'Content unavailable.' : 'No entries published yet.'}</p> : children}</div>
    </section>
}
