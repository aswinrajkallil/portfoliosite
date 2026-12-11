import {useRef,useState} from 'react'
import {Button} from './components/UI.jsx'
import {handleError} from './lib/adminApi.js'

import {uploadImage} from './lib/uploadImage.js'

export default function ProjectImages({value,change,originalCover,busy,setBusy,notify}){
  const [progress,setProgress]=useState(null)
  const lock=useRef(false)
  async function add(file,field,index){
    if(!file || busy || lock.current)return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){
      notify('Choose a JPEG, PNG or WebP up to 5 MiB.','error');return
    }
    lock.current=true;setBusy(true);setProgress(0)
    try{
      const asset=await uploadImage(file,setProgress)
      if(field==='coverImage') change(field,asset)
      else {const gallery=[...value.gallery];gallery[index ?? gallery.length]=asset;change(field,gallery)}
    }catch(e){handleError(e,notify)}
    finally{lock.current=false;setBusy(false);setProgress(null)}
  }
  function picker(label,field,index){
    return <label className="image-picker" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void add(e.dataTransfer.files[0],field,index)}}>
      {label}<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>{void add(e.target.files[0],field,index);e.target.value=''}}/></label>
  }
  function move(i,step){const items=[...value.gallery];items.splice(i+step,0,items.splice(i,1)[0]);change('gallery',items)}
  return <section><h3>Cover image</h3>{value.coverImage && <img className="project-preview" alt="Cover preview" src={value.coverImage.url}/>}
    {picker(value.coverImage?'Replace cover':'Add cover','coverImage')}
    {value.coverImage && value.coverImage.url!==originalCover?.url && <Button onClick={()=>change('coverImage',originalCover)}>Undo cover selection</Button>}
    {originalCover && <small>The API supports replacing a saved cover. It cannot clear one.</small>}
    {value.gallery && <><h3>Gallery</h3><div className="cards">{value.gallery.map((asset,i)=><div key={i}>
      <img className="project-preview" alt={'Gallery image '+(i+1)} src={asset.url || asset}/>
      {picker('Replace image '+(i+1),'gallery',i)}
      <Button disabled={!i} onClick={()=>move(i,-1)}>Earlier</Button>
      <Button disabled={i===value.gallery.length-1} onClick={()=>move(i,1)}>Later</Button>
      <Button onClick={()=>change('gallery',value.gallery.filter((_,j)=>j!==i))}>Remove</Button>
    </div>)}</div>{picker('Add gallery image','gallery')}</>}
    {progress!==null && <label>Uploading image <progress max="100" value={progress}/>{progress}%</label>}
  </section>
}
