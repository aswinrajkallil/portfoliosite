import {useCallback,useEffect,useRef,useState} from 'react'
import {get,post} from '../lib/api.js'
import {list,handleError} from './lib/adminApi.js'
import {canLeave,clearDrafts} from './components/hooks.js'
import {Badge,Button,PageHeader,EmptyState,Skeleton,Toast} from './components/UI.jsx'
import ContentManager from './ContentManager.jsx'
import Chatbot from './Chatbot.jsx'
import Settings from './Settings.jsx'
import Messages from './Messages.jsx'
import Login from './Login.jsx'
import './admin.css'

const collections=['projects','skills','experience','education','certificates','messages','profile']
const sections=['overview',...collections,'settings','chatbot']
const label=s=>s[0].toUpperCase()+s.slice(1)
const url=s=>s==='overview'?'/admin/aswin':'/admin/aswin/'+s
function Shell({email,logout,notify}){
  const [path,setPath]=useState(location.pathname),[drawer,setDrawer]=useState(false)
  const [cards,setCards]=useState({}),[health,setHealth]=useState('checking')
  const onCounts=useCallback((count,unread)=>setCards(prev=>({...prev,messages:{count,unread}})),[])
  const current=sections.find(s=>url(s)===path.replace(/\/$/,''))
  const nav=useRef(null)
  useEffect(()=>{if(drawer)(nav.current.querySelector('[aria-current="page"]') || nav.current.querySelector("a"))?.focus()},[drawer])
  const index=useRef(history.state?.adminIndex ?? 0)
  useEffect(()=>{
    history.replaceState({...history.state,adminIndex:index.current},'')
    let restoring=false
    function pop(){
      if(restoring){restoring=false;return}
      const next=history.state?.adminIndex ?? 0
      if(!canLeave() && next!==index.current){restoring=true;history.go(index.current-next);return}
      index.current=next;setPath(location.pathname);setDrawer(false)
    }
    window.addEventListener('popstate',pop);return ()=>window.removeEventListener('popstate',pop)
  },[])
  function link(s,children){
    return <a href={url(s)} aria-current={current===s?'page':undefined} onClick={e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      if(path!==url(s)){if(!canLeave())return;history.pushState({adminIndex:++index.current},'',url(s));setPath(url(s))}
      setDrawer(false);document.getElementById('admin-content')?.focus()
    }}>{children}</a>
  }
  useEffect(()=>{
    let active=true
    collections.forEach(async section=>{
      let card
      try {
        const rows=await list(section)
        card={count:rows.length}
        if(section==='projects')card.published=rows.filter(r=>r.published).length
        if(section==='messages')card.unread=rows.filter(r=>!r.read).length
      }catch{card={error:true}}
      if(active)setCards(prev=>section==='messages' && prev.messages ? prev : {...prev,[section]:card})
    })
    get('/health').then(r=>{if(active)setHealth(r.status)}).catch(e=>{if(active)setHealth(e.status===503?'unavailable':'unreachable')})
    return ()=>{active=false}
  },[])
  async function signOut(){if(!canLeave())return;try{await post('/api/auth/logout');clearDrafts();logout()}catch(e){handleError(e,notify)}}
  return <><a className="skip" href="#admin-content">Skip to content</a>
    <header><Button className="menu" aria-expanded={drawer} aria-controls="admin-nav" onClick={()=>setDrawer(!drawer)}>Menu</Button><span>{email}</span><a href="/" target="_blank" rel="noreferrer">View site</a><Button onClick={signOut}>Sign out</Button></header>
    <div className="workspace"><nav ref={nav} onBlur={e=>{if(drawer && !e.currentTarget.contains(e.relatedTarget) && !e.relatedTarget?.closest(".menu"))setDrawer(false)}} id="admin-nav" aria-label="Admin sections" className={drawer?'open':''} onKeyDown={e=>{if(e.key==='Escape'){setDrawer(false);document.querySelector('.admin-shell .menu')?.focus()}}}>{sections.map(s=><div key={s}>{link(s,<>{label(s)} {s==='messages' && cards.messages?.unread!=null && <Badge>{cards.messages.unread}</Badge>}</>)}</div>)}</nav>
    <main id="admin-content" tabIndex="-1"><PageHeader>{current?label(current):'Page not found'}</PageHeader>
    {current==='overview'?<><p>Server health <Badge>{health}</Badge></p><div className="cards">{collections.map(s=>{
      const card=cards[s]
      return <section className="panel" key={s}><h2>{link(s,label(s))}</h2>{!card?<Skeleton/>:card.error?<p>Could not load {s}.</p>:<><strong>{card.count}</strong>{s==='messages' && <p>{link(s,card.unread+' unread')}</p>}{s==='projects' && <p>{card.published} published · {card.count-card.published} drafts</p>}</>}</section>
    })}<section className="panel"><h2>{link("chatbot","Chatbot")}</h2><p>Edit the assistant and test a draft.</p></section></div><p>Changes on the live site can take about a minute to appear because public data is cached.</p></>:current==='chatbot'?<Chatbot notify={notify}/>:current==='settings'?<Settings notify={notify}/>:current==='messages'?<Messages notify={notify} onCounts={onCounts}/>:collections.includes(current)?<ContentManager key={current} section={current} notify={notify}/>:<EmptyState>{link('overview','Back to Overview')}</EmptyState>}</main></div></>
}
export default function AdminApp(){
  const [email,setEmail]=useState(undefined),[error,setError]=useState(''),[notice,setNotice]=useState(null)
  const notify=useCallback((message,type='success')=>setNotice({message,type}),[])
  const dismiss=useCallback(()=>setNotice(null),[])
  const owner=useRef(null)
  function signedIn(next){if(owner.current && owner.current!==next)clearDrafts();owner.current=next;setEmail(next);setError('')}
  useEffect(()=>{let active=true
    get('/api/auth/me').then(r=>{if(active){owner.current=r.email;setEmail(r.email)}}).catch(e=>{if(active){if(e.status!==401)setError(e.message);setEmail(null)}})
    function expired(){setEmail(null);notify('Session expired, sign in again','error')}
    window.addEventListener('admin:expired',expired)
    return ()=>{active=false;window.removeEventListener('admin:expired',expired)}
  },[notify])
  return <div className="admin-shell">{email===undefined?<main><Skeleton/></main>:email?<Shell email={email} logout={()=>setEmail(null)} notify={notify}/>:<Login initialError={error} signedIn={signedIn}/>}<Toast notice={notice} dismiss={dismiss}/></div>
}
