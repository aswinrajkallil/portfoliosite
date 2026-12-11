import {useEffect,useRef} from 'react'
import {Button} from './components/UI.jsx'

export default function ProfileImage({current,file,onSelect,progress,error,disabled}){
  const preview=useRef(null)
  useEffect(()=>{
    if(!file)return
    const url=URL.createObjectURL(file)
    preview.current.src=url
    return ()=>URL.revokeObjectURL(url)
  },[file])
  return <section>
    <h3>Profile image</h3>
    {current && <img className="project-preview" src={current} alt="Current profile"/>}
    <label className="image-picker" onDragOver={e=>e.preventDefault()} onDrop={e=>{
      e.preventDefault()
      if(!disabled)onSelect(e.dataTransfer.files[0])
    }}>
      {current?'Replace profile image':'Choose a profile image'} — drop here or browse
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
        onSelect(e.target.files[0])
        e.target.value=''
      }}/>
      <small>JPEG, PNG or WebP, up to 5 MiB.</small>
    </label>
    {file && <div><img className="project-preview" ref={preview} alt="Selected profile image preview"/>
      <Button onClick={()=>onSelect(null)}>Discard selection</Button></div>}
    {progress!==null && <label>Uploading profile image <progress max="100" value={progress}/>{progress}%</label>}
    {error && <p role="alert">{error}</p>}
  </section>
}
