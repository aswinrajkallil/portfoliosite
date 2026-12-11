export function selectPublicProjects(records) {
    const published = records.filter(project => project.published)
    const lead = published.find(project => project.featured) || published[0]
    return { lead, archive: published.filter(project => project !== lead) }
}
