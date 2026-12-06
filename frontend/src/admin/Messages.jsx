import {useEffect,useState} from 'react'
import {list,remove,handleError} from './lib/adminApi.js'
import {patch} from '../lib/api.js'
import {Badge,Button,ConfirmDialog,EmptyState,Skeleton} from './components/UI.jsx'

export default function Messages({notify,onCounts}){
  const [rows,setRows]=useState(null),[error,setError]=useState(''),[version,refresh]=useState(0)
  const [selected,select]=useState(null),[query,search]=useState(''),[unread,filter]=useState(false)
  const [confirm,ask]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true)
  useEffect(()=>{
    let active=true
    list('messages').then(data=>{if(active){setRows(data);setError('')}}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)})
    return ()=>{active=false}
  },[version])
  useEffect(()=>{if(rows)onCounts(rows.length,rows.filter(r=>!r.read).length)},[rows,onCounts])
  const message=rows?.find(r=>r._id===selected)
  async function open(row){
    select(row._id)
    if(row.read)return
    setBusy(true)
    try{const saved=await patch('/api/admin/messages/'+row._id+'/read');setRows(prev=>prev.map(r=>r._id===saved._id?saved:r))}
    catch(e){handleError(e,notify)}finally{setBusy(false)}
  }
  async function destroy(){
    ask(false);setBusy(true)
    try{await remove('messages',selected);setRows(prev=>prev.filter(r=>r._id!==selected));select(null);notify('Message deleted','success')}
    catch(e){if(e.status!==401)notify(e.message,'error')}finally{setBusy(false)}
  }
  const visible=(rows||[]).filter(r=>(!unread||!r.read)&&[r.name,r.email,r.message].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <><div className="project-tools"><label>Search messages<input value={query} onChange={e=>search(e.target.value)}/></label>
    <label>Show<select value={unread?'unread':'all'} onChange={e=>filter(e.target.value==='unread')}><option value="all">All messages</option><option value="unread">Unread</option></select></label>
    <Button disabled={busy||loading} onClick={()=>{setLoading(true);refresh(version+1)}}>Refresh</Button></div>
    {error && <p role="alert">{error}</p>}
    {loading && <Skeleton/>}
    {rows && <div className={'inbox '+(message?'detail-open':'')}><div className="inbox-list">{visible.map(r=><button key={r._id} disabled={busy||loading} className={r.read?'':'unread'} aria-current={selected===r._id?'true':undefined} onClick={()=>open(r)}>
      {!r.read && <span aria-label="Unread">● </span>}{r.name}<small>{r.email} · {new Date(r.createdAt).toLocaleString()}</small></button>)}
      {!visible.length && <EmptyState>{rows.length?'No matching messages':'No messages yet'}</EmptyState>}</div>
      {message && <article className="panel inbox-detail"><Button onClick={()=>select(null)}>Back to messages</Button><h2>{message.name}</h2><p>{message.email}</p><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
        {message.emailFailed && <p><Badge>Email notification failed, you only see it here</Badge></p>}
        <p className="message-body">{message.message}</p><a href={'mailto:'+encodeURIComponent(message.email).replace('%40','@')+'?subject=Re%3A%20your%20message'}>Reply by email</a> <Button disabled={busy||loading} onClick={()=>ask(true)}>Delete</Button></article>}
    </div>}{confirm && message && <ConfirmDialog title={'Delete message from '+message.name+'?'} onClose={()=>ask(false)} onConfirm={destroy}>This cannot be undone.</ConfirmDialog>}</>
}
