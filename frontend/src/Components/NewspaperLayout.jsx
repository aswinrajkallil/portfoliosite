import { useEffect, useState, useSyncExternalStore } from 'react'
import Chatbot from './Chatbot.jsx'
import ArcadeHud from './ArcadeHud.jsx'
import ArcadeSpace from './ArcadeSpace.jsx'
import SpaceScenes from './SpaceScenes.jsx'
import UfoLoader from './UfoLoader.jsx'
import RocketCursor from './RocketCursor.jsx'
import { RetroSFX } from '../utils/retroSfx.js'
import { useSiteData } from '../data/useSite.js'
import '../fonts.css'
import './NewspaperLayout.css'
import './PublicUtilities.css'
import './RetroArcade.css'
import './ArcadeMotion.css'

const motionQuery = '(prefers-reduced-motion: reduce)'
function subscribeMotion(notify) {
    const media = window.matchMedia(motionQuery)
    media.addEventListener('change',notify)
    return () => media.removeEventListener('change',notify)
}

export default function NewspaperLayout({ children }) {
    const { source, loading, error, refresh } = useSiteData()
    const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false)
    const [preference,setPreference] = useState(null)
    const fx = preference ?? !reduced
    useEffect(() => {
        RetroSFX.setEnabled(fx)
        return () => RetroSFX.setEnabled(false)
    },[fx])
    function play(event) {
        if (!fx || event.target.closest('[data-fx-toggle]')) return
        if (event.target.closest('.trophy')) RetroSFX.coin()
        else if (event.target.closest('button,a[href]')) RetroSFX.click()
    }
    return <div className={'portfolio-public' + (fx ? '' : ' calm')} id="home" onClick={play}>
        <ArcadeSpace active={fx && !reduced} />
        <SpaceScenes active={fx && !reduced} />
        <UfoLoader active={fx && !reduced} ready={!loading || source!=='none'} />
        <RocketCursor active={fx && !reduced} />
        <a className="news-skip" href="#news-main">Skip to content</a>
        <ArcadeHud fx={fx} toggle={() => setPreference(!fx)} />
        <div className="astro-shell">
            {source === 'none' && loading && <p className="sr-only" role="status">Loading portfolio.</p>}
            {error && <div role="status">{source === 'none' ? 'Portfolio content is unavailable.' : 'Showing the last available portfolio update.'}
                {' '}<button type="button" aria-label="Retry loading portfolio" disabled={loading} onClick={refresh}>Retry</button></div>}
            {children}
        </div>
        {(source === 'api' || source === 'cache') && <div data-nosnippet=""><Chatbot /></div>}
    </div>
}
