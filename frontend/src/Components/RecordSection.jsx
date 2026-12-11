import { useSite } from '../data/useSite.js'

const headings = { experience: 'Experience', certificates: 'Certificates', education: 'Education' }

export default function RecordSection({ kind }) {
    const records = useSite()[kind]
    return <>
        <h2 className="news-section-title">{headings[kind]}</h2>
        <div className="news-columns">
            {records.map(record => {
                const title = kind === 'education' ? record.course || record.degree : record.role || record.title
                const organization = record.company || record.institution || record.issuer
                return <article key={record._id}>
                    {title && <h3>{title}</h3>}
                    {organization && <p className="news-label">{organization}</p>}
                    {record.description && <p>{record.description}</p>}
                    {record.verificationUrl && <a href={record.verificationUrl} target="_blank" rel="noreferrer">Verify credential ↗</a>}
                </article>
            })}
        </div>
    </>
}
