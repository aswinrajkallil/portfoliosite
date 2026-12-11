import { formatPublicationDate } from '../lib/publicationDate.js'

export default function NewspaperHeader() {
    return <header className="news-header" id="home">
        <div className="news-meta"><span>Independent Developer Edition</span><time>{formatPublicationDate()}</time></div>
        <h1>THE ASWIN RAJ</h1>
    </header>
}
