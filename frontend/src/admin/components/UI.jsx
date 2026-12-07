import { cloneElement, useEffect, useId, useRef, useState } from 'react'

export function FormField({label,hint,error,required,children}) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}{required && ' *'}</label>
    {cloneElement(children,{id,required,'aria-invalid':!!error,'aria-describedby':id+'-help'})}
    <small id={id+'-help'}>{error || hint}</small></div>
}
export const TextInput = props => <input {...props}/>
export const Textarea = props => <textarea {...props}/>
export const Select = props => <select {...props}/>
export const Toggle = props => <input type="checkbox" {...props}/>
export function TagInput({value,onChange,...props}) {
  const [text,setText] = useState('')
  return <div><input {...props} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{
    if(e.key==='Enter'){e.preventDefault(); const tag=text.trim(); if(tag && !value.includes(tag)) onChange([...value,tag]); setText('')}
  }}/>{value.map(tag=><button type="button" key={tag} aria-label={'Remove '+tag} onClick={()=>onChange(value.filter(v=>v!==tag))}>{tag} ×</button>)}</div>
}
export function Button({variant='secondary',loading,disabled,children,...props}) {
  return <button type="button" className={variant} disabled={disabled || loading} {...props}>{loading && <span className="spinner"/>}{children}</button>
}
export const Badge = ({children}) => <span className="badge">{children}</span>
export const Skeleton = () => <span className="skeleton" role="status">Loading…</span>
export const EmptyState = ({children}) => <div className="panel">{children}</div>
export const PageHeader = ({children}) => <h1>{children}</h1>
export function Toast({notice,dismiss}) {
  useEffect(()=>{if(notice){const timer=setTimeout(dismiss,5500);return ()=>clearTimeout(timer)}},[notice,dismiss])
  return <div aria-live="polite">{notice && <div className={'toast '+notice.type}>{notice.message} <button aria-label="Dismiss notification" onClick={dismiss}>×</button></div>}</div>
}
export function ConfirmDialog({title,children,onConfirm,onClose}) {
  const ref=useRef(null), id=useId()
  useEffect(()=>{const dialog=ref.current, opener=document.activeElement;dialog.showModal();return ()=>{dialog.close();(opener?.isConnected ? opener : document.getElementById('admin-content'))?.focus()}},[])
  return <dialog ref={ref} aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose()}}><h2 id={id}>{title}</h2><p>{children}</p><Button autoFocus onClick={onClose}>Cancel</Button> <Button variant="primary" onClick={onConfirm}>Confirm</Button></dialog>
}
