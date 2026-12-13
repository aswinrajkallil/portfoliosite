import { useState } from 'react'
import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'

const sprite = ['....HHHHHHHH....','...HHHHHHHHHH...','...HSSSSSSSS H...','...HSEEEEEESH...',
    '...HSSSSSSSS H...','....SSSSSSSS....','.....CCCCCC.....','...CCCCCCCCCC...',
    '..CCYYYYYYYYCC..','..CCYCCCCCCYCC..','..SSCCCCCCCCSS..','..SSCCCCCCCCSS..',
    '....BBBBBBBB....','....BBB..BBB....','....BBB..BBB....','...KKKK..KKKK...']
const colors = { H:'#241b15', S:'#f5c29b', E:'#111122', C:'#3de0ff', Y:'#ffd23f', B:'#1e293b', K:'#f4f1e1' }

function Portrait({src, children}) {
    const [state, setState] = useState('loading')
    return <div className="player-portrait" aria-busy={state === 'loading'}>
        {state === 'failed' ? children : <img src={src} alt="Portrait of Aswin Raj K C" width="280" height="280"
            ref={node => {
                if (node?.complete) setState(node.naturalWidth ? 'ready' : 'failed')
            }}
            onLoad={() => setState('ready')} onError={() => setState('failed')} />}
    </div>
}

export default function Hero() {
    const {profile,settings} = useSite()
    const resume = profile.resumeUrl || settings.resumeUrl || ''
    const resumeHref = /^\/(?!\/)/.test(resume) ? resume : httpUrl(resume)
    const availability = profile.availability ?? settings.availability
    const avatar = <svg viewBox="0 0 16 16" role="img" aria-label="Pixel art developer avatar">
                {sprite.flatMap((row,y) => [...row.replaceAll(' ','')].map((cell,x) => colors[cell] &&
                    <rect key={16*y+x} x={x} y={y} width="1" height="1" fill={colors[cell]} />))}
            </svg>
    return <section id="start" className="hero-grid">
        <div id="about">
            <p className="arcade-tag">▸ PLAYER 1 READY · {profile.location || 'KOZHIKODE, IN'}</p>
            <h1>{profile.name || 'ASWIN RAJ K C'}</h1>
            <p className="tagline">{profile.headline || profile.bio || profile.introduction || profile.about || profile.title || settings.heroDescription}</p>
            <p className="start-prompt blink">PRESS START TO EXPLORE</p>
            <div className="btn-row"><a className="btn" href="#projects">▶ START GAME</a>
                {resumeHref && <a className="btn alt" href={resumeHref} target="_blank" rel="noopener noreferrer">RÉSUMÉ ↗</a>}
                <a className="btn cyan" href="#contact">✉ SEND TRANSMISSION</a></div>
            {availability && <p className="avail"><span className="blink" aria-hidden="true">■</span> STATUS: {typeof availability === 'string' ? availability : 'OPEN FOR FULL-STACK ROLES'}</p>}
        </div>
        <div className="panel sprite-box">
            {settings.profileDisplayMode === 'photo' && profile.imageUrl ? <Portrait key={profile.imageUrl} src={profile.imageUrl}>{avatar}</Portrait> : avatar}
            <dl className="stats-mini">{[['CLASS','FULL STACK DEV'],['MAIN STACK','MERN / POSTGRES'],['BASE','KOZHIKODE, KERALA'],['WEAPON','CLEAN ARCHITECTURE']].map(([label,value]) =>
                <div key={label}><dt>{label}: </dt><dd>{value}</dd></div>)}</dl>
        </div>
    </section>
}
