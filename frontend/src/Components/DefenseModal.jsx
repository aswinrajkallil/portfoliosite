import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { advanceDefense, drawDefense, newDefense, WIDTH, HEIGHT, TARGET } from './asteroidDefense.js'
import { RetroSFX } from '../utils/retroSfx.js'

const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'fire'}

export default function DefenseModal({ onAbort, onVerified }) {
    const [phase,setPhase]=useState('ready')
    const [hud,setHud]=useState({score:0,hull:100})
    const canvas=useRef(null), dialog=useRef(null), action=useRef(null)
    const keys=useRef(new Map()), aim=useRef(null)
    const root=document.getElementById('home')
    useEffect(()=>{
        const opener=document.activeElement
        const surrounding=[...root.children].filter(el=>el!==dialog.current.parentElement && !el.inert)
        surrounding.forEach(el=>{el.inert=true})
        const overflow=document.documentElement.style.overflow
        document.documentElement.style.overflow='hidden'
        return ()=>{
            surrounding.forEach(el=>{el.inert=false})
            document.documentElement.style.overflow=overflow
            opener?.focus({preventScroll:true})
        }
    },[root])
    useEffect(()=>{
        if(phase==='won') {
            const timer=setTimeout(onVerified,1100)
            return ()=>clearTimeout(timer)
        }
        if(phase!=='playing') { action.current?.focus(); return }
        const surface=canvas.current,ctx=surface.getContext('2d')
        const game=newDefense(), held=keys.current
        held.clear();aim.current=null;surface.focus()
        let frame,last=performance.now()
        function resetInput(){held.clear();aim.current=null}
        function tick(now){
            const dt=Math.min((now-last)/1000,.035)
            last=now
            const values=new Set(held.values())
            const input={left:values.has('left'),right:values.has('right'),up:values.has('up'),down:values.has('down'),fire:values.has('fire'),aim:aim.current}
            const beforeScore=game.score,beforeHull=game.hull
            const result=advanceDefense(game,input,dt,RetroSFX)
            drawDefense(ctx,game,input.up)
            if(game.score!==beforeScore || game.hull!==beforeHull) setHud({score:game.score,hull:game.hull})
            if(result==='playing') frame=requestAnimationFrame(tick)
            else {if(result==='won') RetroSFX.win();setPhase(result)}
        }
        frame=requestAnimationFrame(tick)
        window.addEventListener('blur',resetInput)
        document.addEventListener('visibilitychange',resetInput)
        return ()=>{cancelAnimationFrame(frame);resetInput();window.removeEventListener('blur',resetInput);document.removeEventListener('visibilitychange',resetInput)}
    },[phase,onVerified])
    function start(){setHud({score:0,hull:100});setPhase('playing')}
    function keyDown(e){
        if(e.key==='Escape'){e.preventDefault();onAbort();return}
        if(e.key==='Tab'){
            const controls=dialog.current.querySelectorAll('button:not([disabled]),canvas[tabindex="0"]')
            const visible=[...controls].filter(el=>el.getClientRects().length)
            const first=visible[0],last=visible.at(-1)
            if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus()}
            else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus()}
        }
        if(phase==='playing' && bindings[e.code] && e.target===canvas.current){
            e.preventDefault();keys.current.set(e.code,bindings[e.code])
            if(['left','right'].includes(bindings[e.code])) aim.current=null
        }
    }
    function point(e){
        if(phase!=='playing' || e.pointerType==='touch') return
        const box=e.currentTarget.getBoundingClientRect()
        aim.current={x:(e.clientX-box.left)*WIDTH/box.width,y:(e.clientY-box.top)*HEIGHT/box.height}
    }
    const release=e=>keys.current.delete(e.pointerId)
    return createPortal(<div className="defense-backdrop" onClick={e=>{if(e.target===e.currentTarget)onAbort()}}>
        <div id="captcha-modal" role="dialog" aria-modal="true" aria-labelledby="cap-title" ref={dialog}
            onKeyDown={keyDown} onKeyUp={e=>keys.current.delete(e.code)}>
            <header><h2 id="cap-title">⚠ HUMAN VERIFICATION: ASTEROID DEFENSE</h2><button aria-label="Abort verification" onClick={onAbort}>ABORT [ESC]</button></header>
            <div className="cap-hud"><span>SCORE: {hud.score}</span><span>TARGET: {TARGET} PTS</span><span>HULL: {hud.hull}%</span></div>
            <div className="cap-field">
                <canvas ref={canvas} width={WIDTH} height={HEIGHT} tabIndex={phase==='playing'?0:-1} aria-label="Asteroids defense playfield" aria-describedby="cap-help"
                    onBlur={()=>keys.current.clear()} onPointerMove={point}
                    onPointerDown={e=>{if(phase==='playing' && e.button===0){point(e);e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);keys.current.set(e.pointerId,'fire')}}}
                    onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}/>
                {phase!=='playing' && <div className="cap-overlay" role="status">
                    <strong>{phase==='won'?'VERIFIED HUMAN PILOT!':phase==='failed'?'HULL BREACHED!':'I’M NOT A ROBOT'}</strong>
                    <p>{phase==='failed'?'Robots crash into asteroids. Try again to verify!':phase==='ready'?'Destroy asteroids to score 600 points.':''}</p>
                    {phase!=='won' && <button className="btn cyan" aria-label={phase === 'failed' ? 'Retry defense' : 'Start defense'} ref={action} onClick={start}>{phase==='failed'?'▶ RETRY DEFENSE':'▶ START DEFENSE'}</button>}
                </div>}
            </div>
            <p id="cap-help">WASD / arrows to turn and thrust · Space to fire · Mouse to aim and fire</p>
            <div className="cap-pad">{[['left','◀'],['right','▶'],['up','▲'],['fire','FIRE']].map(([command,label])=>
                <button key={command} aria-label={command==='up'?'Thrust':command} disabled={phase!=='playing'}
                    onPointerDown={e=>{e.preventDefault();aim.current=null;e.currentTarget.setPointerCapture(e.pointerId);keys.current.set(e.pointerId,command)}}
                    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>{label}</button>)}</div>
        </div>
    </div>,root)
}
