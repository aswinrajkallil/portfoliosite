import { useSite } from '../data/useSite.js'
import ArcadeSection from './ArcadeSection.jsx'

export default function TechStack() {
    const {skills} = useSite()
    const groups = new Map()
    for (const skill of [...skills].sort((a,b) => a.order - b.order)) {
        const group = (skill.category || skill.group || 'Other').toUpperCase()
        if (!groups.has(group)) groups.set(group,[])
        groups.get(group).push(skill)
    }
    return <ArcadeSection id="skills" tag="INVENTORY" title="TECH ARSENAL" empty={!skills.length}>
        <div className="inv">{[...groups].map(([group,items]) => <article className="panel" key={group}>
            <h3>{group}</h3><ul className="chips">{items.map(skill => <li key={skill._id || skill.name}>{skill.name}</li>)}</ul>
        </article>)}</div>
    </ArcadeSection>
}
