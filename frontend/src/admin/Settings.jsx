import {useState,useEffect} from 'react'
import {get,patch,upload} from '../lib/api.js'
import {handleError} from './lib/adminApi.js'
import {useDraft,useUnsavedChanges} from './components/hooks.js'
import {Button,FormField,TextInput,Textarea,Toggle,Skeleton} from './components/UI.jsx'

const groups={
  Hero:'heroTitle heroSubtitle heroDescription availability',
  'Contact and links':'email location socials.github socials.linkedin socials.instagram',
  Resume:'resumeUrl',
  'Section headings and copy':'connectTitle techStackTitle technologiesTitle technologiesDescription roadmapTitle roadmapDescription contactTitle contactDescription',
  'Footer and chatbot':'footerName footerTagline copyrightText chatbotGreeting',
  SEO:'seo.title seo.description seo.ogImage',
}
const isUrl=k=>k.startsWith('socials.') || ['resumeUrl','seo.ogImage'].includes(k)
function validUrl(value){try{return ['http:','https:'].includes(new URL(value).protocol)}catch{return false}}
function read(obj,key){return key.split('.').reduce((v,k)=>v?.[k],obj) ?? (key==='availability'?false:'')}
function SettingsForm({base,setBase,notify}){
  const [draft,setDraft]=useDraft('settings',{})
  const [errors,setErrors]=useState({}),[busy,setBusy]=useState(false)
  const changes=Object.entries(draft).filter(([k,v])=>v!==read(base,k))
  useUnsavedChanges(changes.length>0 || busy)
  function change(key,value){setDraft(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}))}
  async function save(e){
    e.preventDefault()
    if(busy || !changes.length)return
    const body={},invalid={}
    for(const [key,value] of changes){
      if(isUrl(key) && !validUrl(value))invalid[key]='Enter an HTTP or HTTPS URL. A saved URL can only be replaced.'
      const [parent,child]=key.split('.')
      if(child){body[parent]??={};body[parent][child]=value}else body[parent]=value
    }
    if(Object.keys(invalid).length){setErrors(invalid);return}
    setBusy(true)
    try{const updated=await patch('/api/admin/settings',body);setBase(updated);setDraft({});setErrors({});notify('Settings saved','success')}
    catch(e){setErrors(handleError(e,notify))}
    finally{setBusy(false)}
  }
  async function pick(file,key){
    if(!file)return
    const pdf=key==='resumeUrl'
    if(!(pdf?['application/pdf']:['image/jpeg','image/png','image/webp']).includes(file.type)||file.size>5*1024*1024){
      setErrors(prev=>({...prev,[key]:pdf?'Choose a PDF up to 5 MiB.':'Choose a JPEG, PNG or WebP up to 5 MiB.'}));return
    }
    const data=new FormData();data.append(pdf?'file':'image',file);setBusy(true)
    try{const asset=await upload('/api/admin/uploads'+(pdf?'/resume':''),data,{timeout:60000});change(key,asset.url)}
    catch(e){handleError(e,notify)}finally{setBusy(false)}
  }
  return <form onSubmit={save} noValidate><fieldset className="settings-fields" disabled={busy}>{Object.entries(groups).map(([group,keys])=><details className="panel" key={group} open={group==='Hero'||keys.split(' ').some(k=>errors[k])}><summary>{group}</summary>{keys.split(' ').map(k=>{
    const value=draft[k]??read(base,k)
    const props={value,onChange:e=>change(k,e.target.value)}
    const label=k==='availability'?'Show Available to Work badge':k.replace(/^.*\./,'').replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())
    return <div key={k}><FormField label={label} error={errors[k]} hint={isUrl(k)&&read(base,k)?'A saved URL can be replaced but cannot be cleared.':undefined}>
      {k==='availability'?<Toggle checked={value} onChange={e=>change(k,e.target.checked)}/>:k.toLowerCase().includes('description')||k==='chatbotGreeting'?<Textarea {...props}/>:<TextInput {...props} type={isUrl(k)?'url':k==='email'?'email':'text'}/>}
    </FormField>{['resumeUrl','seo.ogImage'].includes(k) && <div><label>{k==='resumeUrl'?'Upload PDF':'Upload image'} <input type="file" accept={k==='resumeUrl'?'application/pdf':'image/jpeg,image/png,image/webp'} onChange={e=>{void pick(e.target.files[0],k);e.target.value=''}}/></label> {validUrl(value)&&<a href={value} target="_blank" rel="noreferrer">Open ↗</a>}</div>}
    {k==='chatbotGreeting' && <section aria-label="Chat greeting preview"><h3>Greeting preview</h3><ul>{value.replaceAll(String.fromCharCode(7), "\n").split("\n").map(x=>x.trim()).filter(Boolean).map((line,i)=><li key={i}>• {line.replace(/\*\*/g,'')}</li>)}</ul></section>}</div>
  })}</details>)}</fieldset><div className="settings-save panel"><span aria-live="polite">{changes.length?changes.length+' unsaved changes':'All changes saved'}</span><Button type="submit" disabled={!changes.length||busy}>Save settings</Button></div></form>
}
export default function Settings({notify}){
  const [base,setBase]=useState(null),[error,setError]=useState(''),[attempt,retry]=useState(0)
  useEffect(()=>{let active=true;get('/api/settings',{cache:'no-store'}).then(v=>{if(active)setBase(v)}).catch(e=>{if(active)setError(e.message)});return ()=>{active=false}},[attempt])
  if(base)return <SettingsForm base={base} setBase={setBase} notify={notify}/>
  return error?<p>{error} <Button onClick={()=>retry(attempt+1)}>Retry</Button></p>:<Skeleton/>
}

