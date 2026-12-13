import { useEffect, useRef, useState } from 'react'

const events=[
    {name:'duel',duration:5000,interval:24000},
    {name:'crossing',duration:5400,interval:24000},
    {name:'meteor',duration:4200,interval:24000},
    {name:'visitor',duration:5000,interval:24000},
]

export default function SpaceScenes({active}) {
    const layer=useRef(null)
    const [scene,setScene]=useState(null)
    useEffect(()=>{
        if(!active) return
        const light=matchMedia('(max-width: 768px), (pointer: coarse), (update: slow)')
        let timer,index=0
        function schedule(delay) {
            timer=setTimeout(()=>{
                const event=events[index]
                setScene(event)
                timer=setTimeout(()=>{
                    setScene(null)
                    index=(index+1)%events.length
                    schedule(events[index].interval-event.duration)
                },event.duration)
            },delay)
        }
        function sync() {
            clearTimeout(timer)
            layer.current.hidden=document.hidden || light.matches || Boolean(navigator.connection?.saveData)
            setScene(null)
            if(!document.hidden&&!light.matches&&!navigator.connection?.saveData) schedule(events[index].interval)
        }
        sync()
        light.addEventListener('change',sync)
        document.addEventListener('visibilitychange',sync)
        return ()=>{clearTimeout(timer);light.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)}
    },[active])
    if(!active) return null
    return <div ref={layer} className="space-scenes" aria-hidden="true">
        <svg className="repair-ship" viewBox="0 0 300 170">
            <g stroke="#88a7bc" strokeWidth="2" fill="#344b65">
                <path d="m10 85 32-15 15-25 61 12 29-31 30 4-9 28 67 6 49 21-53 14-75-1-51 36-20-3 23-35-62 5-36-7Z"/>
                <path d="m31 78 45-7 14 6-10 12-51 1Zm63-10 92 3 36 10-104 3Zm112 3 23 1 22 10-29-3Z"/>
                <path d="m54 65 10-12m-1 11 11-10m6 10 9-8m46 44 17-2m-24 9 15-2"/>
            </g>
            <path d="M188 95q48 55 49 10t25 5" fill="none" stroke="#adc8d1"/>
            <g className="repair-pilot" fill="#c3d8d9">
                <rect x="252" y="103" width="8" height="14" rx="2"/><circle cx="263" cy="100" r="7"/>
                <path d="m258 106 9-1 3 13-5 2 3 9-4 1-5-9-3 7-4-2 5-11Z"/>
                <path d="m261 97 7 1-1 5h-7Z" fill="#395474"/>
                <g className="repair-arm"><path d="m266 107 8-4 3-8 3 2-3 10-10 4Z"/><path d="m278 99 5-9" stroke="#e9cf88" strokeWidth="2"/></g>
                <path className="repair-spark" d="m284 87 3-5m0 7 6-1m-12-4-1-4" stroke="#ffdf8a"/>
            </g>
        </svg>
        {scene&&<svg className={'space-event '+scene.name} style={{'--event-time':scene.duration+'ms'}} viewBox="0 0 800 230">
            <defs><g id="event-ufo"><ellipse rx="27" ry="6" fill="#96c7c6"/><path d="M-13-3q12-22 26 0" fill="#647eae"/></g></defs>
            {scene.name==='duel'&&<><use href="#event-ufo" x="140" y="80"/><g className="escaping"><use href="#event-ufo" x="650" y="85"/></g><path className="shot" d="m175 80 65 1" stroke="#ffb0aa" strokeWidth="3"/><path className="return-shot" d="m610 87-48-1" stroke="#91e9ef" strokeWidth="3"/></>}
            {scene.name==='crossing'&&<g className="flyby"><use href="#event-ufo" y="100"/></g>}
            {scene.name==='meteor'&&<g className="flyby"><path d="m0 70 85 9-9 3Z" fill="#bcdfff"/><circle cx="85" cy="80" r="3" fill="white"/></g>}
            {scene.name==='visitor'&&<g className="wave-visitor"><path d="M0 225v-45q20-44 47-10 8 24-19 41l8 14Z" fill="#8db99b"/><path d="m8 178 10 6-8 2Zm21 7 12-10-4 11Z" fill="#192c36"/><path className="wave-arm" d="m32 213 21-17 2-16 4 1 1 10 4-11 3 2-5 18-24 23Z" fill="#8db99b"/></g>}
        </svg>}
    </div>
}
