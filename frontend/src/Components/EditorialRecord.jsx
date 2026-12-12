export function Tags({ values }) {
    const tags = [...new Set((values || []).filter(value => typeof value === 'string' && value.trim()).map(value => value.trim()))]
    return tags.length > 0 && <ul className="edition-tags chips" aria-label="Technologies or skills">
        {tags.map(tag => <li key={tag}>{tag}</li>)}
    </ul>
}
