import NewspaperHeader from './NewspaperHeader.jsx'
import Cursor from './Cursor.jsx'
import Chatbot from './Chatbot.jsx'
import { useSiteData } from '../data/useSite.js'
import './NewspaperLayout.css'
import './PublicUtilities.css'

export default function NewspaperLayout({ children }) {
    const { source, loading, error, refresh } = useSiteData()
    return (
        <div className="App portfolio-public">
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&family=Playfair+Display:ital,wght@0,700;0,900;1,600&display=swap" />
            <Cursor />
            <a className="news-skip" href="#news-main">Skip to content</a>
            <div className="news-sheet">
                <NewspaperHeader />
                {source === 'none' && loading && <p role="status">Loading portfolio…</p>}
                {error && (
                    <div role="status">
                        {source === 'none' ? 'Portfolio content is unavailable.' : 'Showing the last available portfolio update.'}
                        {' '}<button type="button" disabled={loading} onClick={refresh}>Retry</button>
                    </div>
                )}
                {children}
            </div>
            {source !== 'none' && <Chatbot />}
        </div>
    )
}
