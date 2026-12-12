import {useState,useEffect} from 'react'
import { getSession, loginSession } from './lib/adminApi.js'
import {FormField,TextInput,Button} from './components/UI.jsx'

export default function Login({signedIn,initialError}) {
  const [shown,show]=useState(false), [busy,setBusy]=useState(false), [errors,setErrors]=useState({})
  const [message,setMessage]=useState(initialError), [until,setUntil]=useState(0), [now,setNow]=useState(Date.now)
  const seconds=Math.max(0,Math.ceil((until-now)/1000))
  useEffect(()=>{if(!until)return;const timer=setInterval(()=>{const time=Date.now();setNow(time);if(time>=until)setUntil(0)},500);return ()=>clearInterval(timer)},[until])
  async function submit(e){
    e.preventDefault()
    if(busy || seconds)return
    const form=e.currentTarget, email=form.elements.email.value.trim(), password=form.elements.password.value
    const fields={}
    if(!email || !form.elements.email.validity.valid)fields.email='Enter a valid email address.'
    if(!password)fields.password='Enter your password.'
    setErrors(fields);setMessage('')
    if(Object.keys(fields).length){form.elements[Object.keys(fields)[0]].focus();return}
    setBusy(true)
    try {
      await loginSession(email,password)
      try { signedIn((await getSession()).email) }
      catch { setMessage('Signed in, but the browser did not keep the session. This usually means the API domain or cookie settings are wrong.') }
    } catch(error){
      if(error.status===429){const time=Date.now();setNow(time);setUntil(time+1000*(error.retryAfter ?? 900))}
      else {
        const fields=Object.fromEntries(error.errors.map(e=>[e.field,e.message]))
        setErrors(fields);setMessage(error.message)
        requestAnimationFrame(()=>form.elements[Object.keys(fields)[0]]?.focus())
      }
    } finally {setBusy(false)}
  }
  return <main className="login panel"><PageTitle/><form noValidate onSubmit={submit}><fieldset disabled={busy || seconds>0}>
    <FormField label="Email" required error={errors.email}><TextInput type="email" name="email" autoComplete="username"/></FormField>
    <FormField label="Password" required error={errors.password}><TextInput type={shown?'text':'password'} name="password" autoComplete="current-password"/></FormField>
    <Button aria-pressed={shown} onClick={()=>show(!shown)}>{shown?'Hide password':'Show password'}</Button>
    <Button type="submit" variant="primary" loading={busy}>Sign in</Button></fieldset>
    <p aria-live="polite">{seconds?'Too many attempts. Try again in '+seconds+' seconds.':message}</p></form></main>
}
function PageTitle(){return <h1>Admin sign in</h1>}
