import { useCallback, useEffect, useRef, useState } from 'react'
import { useSite } from '../data/useSite.js'
import { sendContact } from '../services/publicApi.js'
import { RetroSFX } from '../utils/retroSfx.js'
import { CONTACT_EMAIL, playerLinks } from '../../../shared/portfolio.mjs'
import DefenseModal from './DefenseModal.jsx'
import './Comms.css'

function DirectLinks(){
    const {profile,settings}=useSite()
    const [notice,setNotice]=useState('')
    const timer=useRef(null)
    useEffect(()=>()=>clearTimeout(timer.current),[])
    const links=playerLinks(profile,settings)
    async function copy(){
        let copied=false
        try {
            await navigator.clipboard.writeText(CONTACT_EMAIL)
            copied=true
        } catch {
            const field=document.createElement('textarea')
            field.value=CONTACT_EMAIL
            field.style.position='fixed'
            field.style.opacity='0'
            const previous=document.activeElement
            document.body.append(field)
            try {field.select();copied=document.execCommand('copy')} catch { /* Manual copy remains available. */ }
            finally {field.remove();previous?.focus()}
        }
        if(copied) RetroSFX.coin()
        setNotice(copied?'COPIED \u2713':'Select the email address to copy it manually.')
        clearTimeout(timer.current)
        timer.current=setTimeout(()=>setNotice(''),2000)
    }
    return <aside className="panel player"><h3>PLAYER 1 DIRECT LINKS</h3>
        <p className="online">■ ONLINE · KOZHIKODE, IN</p>
        <nav aria-label="Player contact links">{[...links].map(([label,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{label.toUpperCase()} ↗</a>)}
            <a href={'mailto:'+CONTACT_EMAIL}>{CONTACT_EMAIL}</a></nav>
        <button type="button" className="btn alt" aria-label="Copy email address" onClick={copy}>COPY EMAIL ▸ CLICK TO COPY</button>
        <span role="status" aria-live="polite">{notice}</span>
    </aside>
}

export default function Contact(){
    const form=useRef(null),pending=useRef(null),busy=useRef(false)
    const [open,setOpen]=useState(false),[sending,setSending]=useState(false)
    const [status,setStatus]=useState({text:'> READY.',kind:''})
    function reportError(text){RetroSFX.boom(false);setStatus({text,kind:'err'})}
    function prepare(e){
        e.preventDefault()
        if(busy.current || pending.current) return
        const data=new FormData(form.current)
        if(data.get('website')) return
        const name=data.get('name').trim(),email=data.get('email').trim(),message=data.get('message').trim(),subject=data.get('subject').trim()
        if(!name || !email || !message) return reportError('> ERROR: ENTER NAME, EMAIL & MESSAGE BEFORE LAUNCH.')
        if(!/^[A-Za-z ]+$/.test(name) || name.length<3) return reportError('> ERROR: USE AT LEAST THREE LETTERS FOR YOUR CALLSIGN.')
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reportError('> ERROR: ENTER A VALID EMAIL FREQUENCY.')
        if(message.length<15) return reportError('> ERROR: ENTER AT LEAST 15 CHARACTERS IN THE PAYLOAD.')
        const body={name,email,message:subject?'Subject: '+subject+'\n\n'+message:message,website:''}
        if(new TextEncoder().encode(JSON.stringify(body)).length>=128*1024) return reportError('> ERROR: SHORTEN PAYLOAD TO UNDER 128 KiB.')
        pending.current=body
        setStatus({text:'> AWAITING HUMAN PILOT VERIFICATION...',kind:''})
        setOpen(true)
    }
    function abort(){pending.current=null;setOpen(false);setStatus({text:'> VERIFICATION ABORTED.',kind:''})}
    const deliver=useCallback(async()=>{
        const body=pending.current
        if(!body || busy.current) return
        pending.current=null;busy.current=true
        setOpen(false);setSending(true);setStatus({text:'> TRANSMITTING...',kind:'sending'})
        try{
            await sendContact(body)
            RetroSFX.win();form.current?.reset();setStatus({text:'> TRANSMISSION DELIVERED! ASWIN WILL RESPOND SOON.',kind:'done'})
        }catch(error){
            RetroSFX.boom(true)
            const reason=error.status===429?'HOURLY LIMIT REACHED (5 SUBMISSIONS PER IP). TRY AGAIN LATER.':
                error.errors?.map(field=>field.message).join(' ') || 'DELIVERY FAILED. PLEASE TRY AGAIN.'
            setStatus({text:'> ERROR: '+reason,kind:'err'})
        }finally{busy.current=false;setSending(false)}
    },[])
    return <section id="contact" className="contact">
        <form ref={form} className="terminal" onSubmit={prepare} noValidate>
            <h2>TRANSMIT MESSAGE<span className="blink">_</span></h2>
            <p>Fill in your coordinates and clear the orbital defense check to send.</p>
            <fieldset disabled={sending}>
                <label>CALLSIGN (NAME)<input name="name" autoComplete="name" required /></label>
                <label>FREQUENCY (EMAIL)<input name="email" type="email" autoComplete="email" required /></label>
                <label>MISSION (SUBJECT)<input name="subject" /></label>
                <label>PAYLOAD (MESSAGE)<textarea name="message" required /></label>
                <input className="comms-trap" name="website" aria-hidden="true" tabIndex={-1} autoComplete="off" />
                <button type="submit" aria-label="Send message" className="btn transmit">▶ SEND MESSAGE</button>
            </fieldset>
            <p className="defense-badge">★ PROTECTED BY ARCADE ASTEROID DEFENSE CAPTCHA</p>
            <div className={'bar '+status.kind} aria-hidden="true"><i /></div>
            <p role="status" className={'status '+status.kind}>{status.text}</p>
        </form>
        <DirectLinks />
        {open && <DefenseModal onAbort={abort} onVerified={deliver} />}
    </section>
}
