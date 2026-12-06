import {useEffect,useState} from 'react'
import {list,update,remove} from './lib/adminApi.js'
import {Button,Badge,EmptyState,Skeleton,ConfirmDialog} from './components/UI.jsx'
import {useDraft} from './components/hooks.js'
import ProjectEditor from './ProjectEditor.jsx'
import {statuses} from './projectStatus.js'

const sortRows=rows=>[...rows].sort((a,b)=>(a.order??0)-(b.order??0))
export default function Projects({notify}){
  const [rows,setRows]=useState(null),[error,setError]=useState(''),[revision,reload]=useState(0)
  const [editing,edit]=useDraft('project-editor',null)
  const [query,search]=useState(''),[publication,filter]=useState(''),[status,setStatus]=useState('')
  const [busy,setBusy]=useState(false),[confirm,setConfirm]=useState(null),[announcement,announce]=useState('')
  useEffect(()=>{
    let active=true
    list('projects').then(data=>{if(active){setRows(sortRows(data));setError('')}}).catch(e=>{if(active)setError(e.message)})
    return ()=>{active=false}
  },[revision])
  if(error)return <EmptyState>{error} <Button onClick={()=>reload(revision+1)}>Retry</Button></EmptyState>
  if(!rows)return <Skeleton/>
  const record=editing==='new'?{order:Math.max(-1,...rows.map(r=>r.order??0))+1}:rows.find(r=>r._id===editing)
  if(record)return <ProjectEditor key={editing} record={record} notify={notify} onClose={()=>edit(null)} onSaved={row=>{
    setRows(sortRows([...rows.filter(r=>r._id!==row._id),row]));edit(row._id)
  }}/>
  const visible=rows.filter(r=>r.title.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!publication || Boolean(r.published)===(publication==='published')) && (!status || r.status===status))
  async function move(id,target){
    if(busy || !target || id===target)return
    const from=rows.findIndex(r=>r._id===id),to=rows.findIndex(r=>r._id===target)
    if(from<0 || to<0)return
    const ordered=[...rows];ordered.splice(to,0,ordered.splice(from,1)[0])
    const changed=ordered.flatMap((r,order)=>r.order===order?[]:[{r,order}])
    setBusy(true);setRows(ordered.map((r,order)=>({...r,order})))
    const results=await Promise.allSettled(changed.map(({r,order})=>update('projects',r._id,{order})))
    if(results.some(x=>x.status==='rejected')){
      setRows(rows)
      await Promise.allSettled(changed.filter((_,i)=>results[i].status==='fulfilled').map(({r})=>update('projects',r._id,{order:r.order??0})))
      notify('Reorder failed. Reloading the saved order.','error');reload(n=>n+1)
    }else announce(rows[from].title+' moved to position '+(to+1))
    setBusy(false)
  }
  async function destroy(){
    const row=confirm;setConfirm(null);setBusy(true);setRows(rows.filter(r=>r._id!==row._id))
    try{await remove('projects',row._id);notify('Project deleted','success')}
    catch(e){setRows(rows);if(e.status!==401)notify(e.message,'error')}
    finally{setBusy(false)}
  }
  return <><div className="project-tools"><label>Search by title<input value={query} onChange={e=>search(e.target.value)}/></label>
    <label>Publication<select value={publication} onChange={e=>filter(e.target.value)}><option value="">All</option><option value="published">Published</option><option value="draft">Draft</option></select></label>
    <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <Button disabled={busy} onClick={()=>edit('new')}>Create project</Button></div>
    {visible.length?<table className="project-list"><thead><tr>{['Title','Phase','Status','Publication','Order','Actions'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{visible.map((r,i)=><tr key={r._id} draggable={!busy} onDragStart={e=>e.dataTransfer.setData('text/plain',r._id)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void move(e.dataTransfer.getData('text/plain'),r._id)}}>
      <td>{r.title}</td><td>{r.phase}</td><td><Badge>{statuses[r.status] || '—'}</Badge></td><td><Badge>{r.published?'Published':'Draft'}</Badge></td><td>#{r.order}</td><td>
      <Button disabled={busy || !i} aria-label={'Move '+r.title+' up'} onClick={()=>move(r._id,visible[i-1]._id)}>↑</Button>
      <Button disabled={busy || i===visible.length-1} aria-label={'Move '+r.title+' down'} onClick={()=>move(r._id,visible[i+1]._id)}>↓</Button>
      <Button disabled={busy} onClick={()=>edit(r._id)}>Edit</Button><Button disabled={busy} onClick={()=>setConfirm(r)}>Delete</Button></td></tr>)}</tbody></table>:<EmptyState>{rows.length?'No matching projects.':'No projects yet.'}</EmptyState>}
    <span aria-live="polite">{announcement}</span>
    {confirm && <ConfirmDialog title={'Delete '+confirm.title+'?'} onClose={()=>setConfirm(null)} onConfirm={destroy}>Its images will also be removed. This cannot be undone.</ConfirmDialog>}</>
}
