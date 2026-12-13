import { useEffect, useRef, useState } from 'react'

const INTRO_MS=2500, LIMIT_MS=4000, FADE_MS=180
const sessionKey='arcade-arrival-seen'
let seen=false

export default function UfoLoader({active,ready}) {
    const [phase,setPhase]=useState('waiting')
    const button=useRef(null), started=useRef(0)
    useEffect(()=>{
        if(seen) return
        try { if(sessionStorage.getItem(sessionKey)) return } catch { /* Storage is optional. */ }
        const timer=setTimeout(()=>{
            seen=true
            try { sessionStorage.setItem(sessionKey,'1') } catch { /* Use the in-memory flag. */ }
            started.current=performance.now()
            setPhase('visible')
        },0)
        return ()=>clearTimeout(timer)
    },[])
    const mounted=phase==='visible'||phase==='fading'
    useEffect(()=>{
        if(!mounted) return
        const previous=document.activeElement, node=button.current
        const siblings=[...node.closest('.arrival').parentElement.children].filter(el=>el!==node.closest('.arrival')&&!el.inert)
        siblings.forEach(el=>{el.inert=true})
        node.focus({preventScroll:true})
        function key(e) {
            if(['Escape','Enter'].includes(e.key)){e.preventDefault();setPhase('fading')}
            if(['Tab','ArrowDown','ArrowUp','PageUp','PageDown','Home','End'].includes(e.key)) e.preventDefault()
        }
        const block=e=>e.preventDefault()
        window.addEventListener('wheel',block,{passive:false})
        window.addEventListener('keydown',key)
        return ()=>{
            window.removeEventListener('wheel',block)
            window.removeEventListener('keydown',key)
            siblings.forEach(el=>{el.inert=false})
            // Give focus back only to something the visitor had focused. Never send it to the hidden
            // "Skip to content" link: focus makes that link slide down over the navbar.
            if(previous&&previous!==document.body&&previous.isConnected) previous.focus({preventScroll:true})
        }
    },[mounted])
    useEffect(()=>{
        if(!mounted) return
        const delay=phase==='fading'?(active?FADE_MS:0):
            Math.max(0,(active?(ready?INTRO_MS:LIMIT_MS-FADE_MS):80)-(performance.now()-started.current))
        const timer=setTimeout(()=>setPhase(phase==='fading'?'done':'fading'),delay)
        return ()=>clearTimeout(timer)
    },[phase,mounted,ready,active])
    if(!mounted) return null
    return <div className={'arrival '+phase} onClick={()=>setPhase('fading')}>
        <div role="status" aria-label="Loading portfolio">
            <svg aria-hidden="true" viewBox="0 0 800 440">
                <defs>
                    <linearGradient id="arrival-sky" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#051415"/><stop offset="1" stopColor="#33735a"/></linearGradient>
                    <linearGradient id="arrival-light" x2="0" y2="1"><stop stopColor="#b3ffd0" stopOpacity=".7"/><stop offset="1" stopColor="#aaffcf" stopOpacity=".04"/></linearGradient>
                    <path id="arrival-pine" d="m0 0-8 17h4l-9 15h6l-10 18h34L7 32h6L4 17h4Z"/>
                </defs>
                <rect width="800" height="440" fill="url(#arrival-sky)"/>
                <g fill="#d8f5de" className="arrival-stars">{Array.from({length:45},(_,i)=><circle key={i} cx={(i*173+22)%799} cy={(i*i*19+13)%215} r={i%3===0?1.5:1}/>)}</g>
                <path d="m0 258 114-94 62 45 89-71 107 105 93-62 95 61 109-96 131 99v195H0Z" fill="#244d42"/>
                <path d="m0 291 142-78 144 63 109-53 136 47 160-69 109 63v176H0Z" fill="#173b33"/>
                {[0,1].map(layer=><g key={layer} fill={layer?'#071911':'#214739'}>{Array.from({length:31},(_,i)=><use key={i} href="#arrival-pine" transform={`translate(${i*28-12} ${245+layer*50+17*Math.sin(i*4)}) scale(${1+(i%4)*.23})`}/>)}</g>)}
                <path d="M0 351q100-30 225 0t280-3 295 2v90H0Z" fill="#030a07"/>
                <g className="arrival-saucer"><path d="m378 125-85 237h214l-85-237Z" fill="url(#arrival-light)"/>
                    <ellipse cx="400" cy="120" rx="82" ry="15" fill="#07110f"/><path d="M362 115q10-51 57-28l19 28" fill="#081714"/>
                    <path d="M347 125q50 15 106 0" fill="none" stroke="#a3e4bc" strokeWidth="3"/></g>
                <g className="arrival-cow" fill="#071710"><path d="m373 289 7-6 29 1 9-9 7 4 8-4-2 9 5 5-11 5-6-1-5 8-2 13h-5l-1-13-15 1-3 14h-5v-16l-8-5-4 6-3-1Z"/></g>
            </svg>
            <span>LOADING...</span>
        </div>
        <button ref={button} type="button" className="btn alt">Skip intro</button>
    </div>
}
