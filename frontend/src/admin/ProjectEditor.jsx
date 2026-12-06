import {useEffect,useRef,useState} from 'react'
import {Button,FormField,TextInput,Textarea,Select,Toggle,TagInput} from './components/UI.jsx'
import {useDraft,useUnsavedChanges,canLeave} from './components/hooks.js'
import {create,update} from './lib/adminApi.js'
import ProjectImages from './ProjectImages.jsx'

const fields={title:'Title',slug:'Slug',phase:'Phase',status:'Status',summary:'Summary',description:'Description',category:'Category',techStack:'Tech stack',githubUrl:'GitHub URL',liveUrl:'Live URL',featured:'Featured',published:'Published',startDate:'Start date',completionDate:'Completion date'}
import {statuses} from './projectStatus.js'
function initial(row){
  const data={}
  for(const key of Object.keys(fields))data[key]=row[key] ?? ''
  for(const key of ['featured','published'])data[key]=Boolean(row[key])
  for(const key of ['startDate','completionDate'])data[key]=data[key].slice(0,10)
  return {...data,techStack:row.techStack || [],gallery:row.gallery || [],coverImage:row.coverImage}
}
export default function ProjectEditor({record,onSaved,onClose,notify}){
  const base=initial(record)
  const [draft,setDraft]=useDraft('project:'+ (record._id || 'new'),null)
  const value=draft?.value ?? base
  const manual=draft?.manual ?? Boolean(record._id)
  const [saving,setSaving]=useState(false),[uploading,setUploading]=useState(false),[errors,setErrors]=useState({})
  const form=useRef(null),locked=useRef(false)
  const changes=Object.fromEntries(Object.entries(value).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(base[k])))
  const dirty=Object.keys(changes).length>0
  useUnsavedChanges(dirty || uploading || saving)
  useEffect(()=>{
    function key(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();form.current?.requestSubmit()}}
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  },[])
  function change(k,v){
    const next={...value,[k]:v}
    if(k==='title'&&!manual)next.slug=v.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
    setDraft({value:next,manual:manual || k==='slug'})
  }
  async function save(e){
    e.preventDefault()
    if(!dirty || uploading || locked.current)return
    locked.current=true;setSaving(true);setErrors({})
    try{
      const data=record._id?{...changes}:{...value,order:record.order}
      if(!data.status)delete data.status
      const row=record._id?await update('projects',record._id,data):await create('projects',data)
      setDraft(null);onSaved(row);notify('Project saved','success')
    }catch(e){
      const mapped=Object.fromEntries((e.errors || []).map(x=>[x.field,x.message]))
      if(e.status===409)mapped.slug='This slug is already in use.'
      setErrors(mapped);if(e.status!==401)notify(e.message,'error')
    }finally{locked.current=false;setSaving(false)}
  }
  function input(k){
    const props={name:k,value:value[k],onChange:e=>change(k,e.target.value)}
    if(k==='techStack')return <TagInput value={value[k]} onChange={v=>change(k,v)}/>
    if(k==='featured'||k==='published')return <Toggle checked={value[k]} onChange={e=>change(k,e.target.checked)}/>
    if(k==='status')return <Select {...props}><option value="" disabled>Choose status</option>{Object.entries(statuses).map(([v,t])=><option key={v} value={v}>{t}</option>)}</Select>
    if(k==='description')return <Textarea {...props} maxLength={16000}/>
    return <TextInput {...props} type={k.endsWith('Date')?'date':k.endsWith('Url')?'url':'text'} pattern={k==='slug'?'[a-z0-9]+(-[a-z0-9]+)*':undefined}/>
  }
  return <form ref={form} onSubmit={save} className="panel project-editor"><h2>{record._id?'Edit project':'Create project'}</h2>
    <fieldset disabled={saving || uploading}>{Object.entries(fields).map(([k,label])=><FormField key={k} label={label} required={k==='title'||k==='slug'} error={errors[k]} hint={k==='description'?value.description.length+' / 16000':undefined}>{input(k)}</FormField>)}
    <ProjectImages value={value} originalCover={base.coverImage} change={change} busy={uploading} setBusy={setUploading} notify={notify}/>
    <Button type="submit" variant="primary" loading={saving} disabled={!dirty}>Save</Button>
    <Button onClick={()=>{if(canLeave()){setDraft(null);onClose()}}}>Back to projects</Button>
    {record.published && <a href="/" target="_blank" rel="noreferrer">View on site ↗</a>}</fieldset></form>
}


