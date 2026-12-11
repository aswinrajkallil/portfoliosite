import { useState } from 'react'
import { useSite } from '../data/useSite.js'
import { optimizedImage } from '../lib/seo.js'
import { coverUrl, dateRange, recordDate } from '../lib/editorialRecord.js'
import { ExternalLink } from './EditorialRecord.jsx'

const headings = { experience: 'Experience', certificates: 'Certificates', education: 'Education' }

function Experience({ record, open }) {
    const description = record.description || ''
    const long = description.length > 320
    const title = record.role || record.title
    return <article className="edition-career">
        <p className="edition-date">{dateRange(record)}</p>
        <div>
            {title && <h3>{title}</h3>}
            <p className="news-label">{[record.company, record.location].filter(Boolean).join(' · ')}</p>
            {description && <p>{long ? description.slice(0, 300).replace(/\s+\S*$/, '') + '…' : description}</p>}
            {long && <button type="button" onClick={event => open('experience', record, event.currentTarget)}>Read full experience</button>}
        </div>
    </article>
}

function Certificate({ record, open }) {
    const src = coverUrl(record)
    const [loaded, setLoaded] = useState('')
    const [failed, setFailed] = useState('')
    const hasImage = src && src !== failed
    return <article className={'edition-credential' + (hasImage ? ' with-image' : '')}>
        {hasImage && <button type="button" className="edition-thumbnail" disabled={loaded !== src}
            aria-label={'Enlarge ' + record.title} onClick={event => open('certificates', record, event.currentTarget)}>
            <img src={optimizedImage(src,400)} width={320} height={240} alt={record.title + ' certificate'} loading="lazy"
                onLoad={() => setLoaded(src)} onError={() => setFailed(src)} />
        </button>}
        <div><h3>{record.title}</h3>
            <p>{record.issuer}</p>
            {record.description && <p>{record.description}</p>}
        </div>
        <div className="edition-credential-meta">
            {record.issueDate && <p>{recordDate(record.issueDate)}</p>}
            {record.credentialId && <p>Credential ID · {record.credentialId}</p>}
            <ExternalLink url={record.verificationUrl}>Verify credential</ExternalLink>
        </div>
    </article>
}

function Education({ record }) {
    const qualification = [...new Set([record.course, record.degree, record.field].filter(Boolean))].join(' · ')
    return <article className="edition-academic">
        <div><h3>{qualification || record.institution}</h3>
            {qualification && <p>{record.institution}</p>}
            {record.description && <p>{record.description}</p>}
            {(record.grade || record.result) && <p>{record.grade || record.result}</p>}
        </div>
        <p className="edition-date">{dateRange(record)}</p>
    </article>
}

export default function RecordSection({ kind, open }) {
    const records = useSite()[kind]
    const Entry = { experience: Experience, certificates: Certificate, education: Education }[kind]
    return <>
        <h2 className="news-section-title">{headings[kind]}</h2>
        <div className={'edition-register edition-' + kind}>
            {records.map(record => <Entry key={record._id} record={record} open={open} />)}
        </div>
    </>
}
