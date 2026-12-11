export function httpUrl(value) {
    if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) return ''
    try {
        const url = new URL(value)
        return !url.username && !url.password ? url.href : ''
    } catch {
        return ''
    }
}

export function coverUrl(record) {
    const url = httpUrl(record.coverImage?.url)
    if (!url || /\.pdf(?:$|[/?#])/i.test(url)) return ''
    return url
}

const month = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })
export function recordDate(value) {
    if (!value) return ''
    const date = new Date(value)
    return Number.isFinite(date.getTime()) ? month.format(date) : ''
}

export function dateRange(record) {
    const start = recordDate(record.startDate)
    const end = record.current === true ? 'Present' : recordDate(record.endDate)
    if (start && end) return [start, end].join(' – ')
    if (start) return 'From ' + start
    if (end && record.current !== true) return 'Until ' + end
    return end
}
