const indiaDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
    timeZone: 'Asia/Kolkata',
})

export function formatPublicationDate(instant = new Date()) {
    return indiaDate.format(instant)
}
