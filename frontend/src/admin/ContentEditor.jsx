import {useEffect,useRef,useState} from 'react'
import {Button,FormField,TextInput,Textarea,Select,Toggle,TagInput} from './components/UI.jsx'
import {canLeave,useDraft,useUnsavedChanges} from './components/hooks.js'
import {create,update} from './lib/adminApi.js'
import ProfileImage from './ProfileImage.jsx'
import {uploadImage} from './lib/uploadImage.js'
import ProjectImages from './ProjectImages.jsx'
import {fields,groups,label,noun} from './contentFields.js'

function initial(key,row){
  if(key==='published'||key==='current')return Boolean(row[key])
  if(key==='skills'||key==='socialLinks')return row[key] || []
  if(key==='coverImage')return row.coverImage
  if(key.endsWith('Date'))return row[key]?.slice(0,10) || ''
  return row[key] ?? ''
}
export default function ContentEditor({section,record,onSaved,onClose,onDelete,notify,quick=false}){
  const schema=(quick?'name* group*':fields[section]).split(' ')
  const base=Object.fromEntries(schema.map(token=>{const key=token.replace('*','');return [key,initial(key,record)]}))
  const [draft,setDraft]=useDraft([section,quick?'quick':record._id || 'new'].join(':'),null)
  const value={...base,...draft}
  const [errors,setErrors]=useState({}),[busy,setBusy]=useState(false),[upload,setUpload]=useState(false)
  const [photo,setPhoto]=useState(null),[progress,setProgress]=useState(null)
  const uploadedPhoto=useRef(null)
  const form=useRef(null),lock=useRef(false)
  const changed=Object.entries(value).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(base[k]))
  useUnsavedChanges(changed.length>0 || Boolean(photo) || busy || upload)
  useEffect(()=>{
    function key(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();form.current?.requestSubmit()}}
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  },[])
  function change(k,v){setDraft(prev=>({...prev,[k]:v}))}
  async function save(e){
    e.preventDefault()
    if((!changed.length && !photo) || lock.current || upload)return
    const entries=record._id?changed:Object.entries(value)
    const data=Object.fromEntries(entries.filter(([,v])=>v!==undefined))
    for(const k of ['role','iconKey','level','email']){
      if(data[k]===''){
        if(record[k]!=null && record[k]!==''){setErrors({[k]:'The API requires a value once this field has been set.'});return}
        delete data[k]
      }
    }
    if(quick)data.order=record.order
    lock.current=true;setBusy(true);setErrors({})
    try{
      if(photo){
        if(!uploadedPhoto.current){
          setProgress(0)
          uploadedPhoto.current=await uploadImage(photo,setProgress,{profile:true})
        }
        data.imageUrl=uploadedPhoto.current.url
        data.imagePublicId=uploadedPhoto.current.publicId
        setProgress(null)
      }
      const row=record._id?await update(section,record._id,data):await create(section,data)
      setPhoto(null);uploadedPhoto.current=null
      setDraft(null);onSaved(row);notify(photo?'Profile image saved':'Saved','success')
    }catch(error){
      if(photo && error.status===401)window.dispatchEvent(new Event('admin:expired'))
      const mapped={}
      for(const item of error.errors || [])mapped[item.field.split('.')[0]]=item.message
      setErrors(mapped);if(error.status!==401)notify(error.message,'error')
    }finally{lock.current=false;setBusy(false);setProgress(null)}
  }
  function control(k){
    const props={name:k,value:value[k],onChange:e=>change(k,e.target.value)}
    if(k==='group')return <Select {...props}><option value="">Choose group</option>{groups.map(g=><option key={g}>{g}</option>)}</Select>
    if(k==='current'||k==='published')return <Toggle checked={value[k]} onChange={e=>change(k,e.target.checked)}/>
    if(k==='description'||k==='introduction'||k==='about')return <Textarea {...props}/>
    if(k==='skills'||k==='socialLinks')return <TagInput value={value[k]} onChange={v=>change(k,v)}/>
    if(k==='level'||k==='order')return <TextInput {...props} type="number" step={k==='order'?1:'any'} min={k==='level'?0:undefined} max={k==='level'?100:undefined} onChange={e=>change(k,e.target.value===''?'':e.target.valueAsNumber)}/>
    return <TextInput {...props} disabled={k==='endDate' && value.current} type={k.endsWith('Date')?'date':k.endsWith('Url')?'url':k==='email'?'email':'text'}/>
  }
  return <form className="panel project-editor" ref={form} onSubmit={save}><h2>{quick?'Quick add skill':(record._id?'Edit ':'Create ')+noun[section]}</h2>
    <fieldset disabled={busy||upload}>{schema.map(token=>{
      const k=token.replace('*','')
      if(k==='imageUrl' && section==='profile')return <ProfileImage key={k} current={base.imageUrl} file={photo}
        disabled={busy} progress={progress} error={errors.imageUrl} onSelect={file=>{
          if(file===undefined)return
          if(file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size>5*1024*1024)){
            setErrors(prev=>({...prev,imageUrl:'Choose a JPEG, PNG or WebP up to 5 MiB.'}))
            return
          }
          setPhoto(file);uploadedPhoto.current=null;setErrors(prev=>({...prev,imageUrl:undefined}))
        }}/>
      if(k==='coverImage')return <div key={k}><ProjectImages value={value} change={change} originalCover={base.coverImage} busy={upload} setBusy={setUpload} notify={notify}/><small>{errors[k]}</small></div>
      return <FormField key={k} label={label(k)} required={token.endsWith('*') || k==='order'} error={errors[k]} hint={['skills','socialLinks'].includes(k)?'Press Enter to add each item.':undefined}>{control(k)}</FormField>
    })}<Button type="submit" variant="primary" disabled={!changed.length && !photo} loading={busy}>{photo?'Upload and save profile':quick?'Add skill':'Save'}</Button>
    {onClose && <Button onClick={()=>{if(canLeave()){setDraft(null);onClose()}}}>Cancel</Button>}
    {onDelete && <Button onClick={()=>{if(canLeave())onDelete()}}>Delete profile</Button>}</fieldset></form>
}
