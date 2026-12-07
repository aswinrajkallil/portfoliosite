import { useEffect, useState } from 'react'
import { get, patch, post } from '../lib/api.js'
import { handleError } from './lib/adminApi.js'
import { useDraft, useUnsavedChanges } from './components/hooks.js'
import { Button, ConfirmDialog, FormField, Select, Skeleton, Textarea, TextInput, Toggle } from './components/UI.jsx'

const endpoint = '/api/admin/chat-config'
const groups = {
  General: ['enabled'],
  'Appearance text': ['assistantName', 'headerSubtitle', 'inputPlaceholder', 'greeting', 'errorMessage'],
  Behaviour: ['tone','responseLength','language','customInstructions','refusalMessage'].map(key => 'behaviour.' + key),
  Knowledge: ['projects','skills','experience','education','certificates','profile','settings','extraFacts'].map(key => 'knowledge.' + key),
  'Model parameters': ['model','temperature','maxTokens','historyLimit'],
  'Suggested questions': ['suggestedQuestions'],
}
const choices = { tone: ['professional','friendly','concise','playful'], responseLength: ['short','medium','detailed'] }
const hints = {
  enabled: 'Changes can take up to a minute on the live site.',
  assistantName: 'Shown in the chat header.', headerSubtitle: 'Shown below the assistant name.',
  greeting: 'The first message visitors see.', inputPlaceholder: 'Shown in the empty message box.',
  errorMessage: 'Shown when a reply cannot be loaded.', tone: 'Sets the writing style.',
  responseLength: 'Short allows 150 tokens, medium 350 and detailed 1000, subject to the token limit.',
  language: 'Use “match the user” or specify a language.', customInstructions: 'Additional behaviour rules, up to 4000 characters.',
  refusalMessage: 'Reply for unknown or off-topic questions.', extraFacts: 'Additional portfolio facts, up to 8000 characters.',
  model: 'OpenRouter model identifier.', temperature: 'Between 0 and 2. Lower values produce more consistent wording.',
  maxTokens: 'Upper limit per response, from 50 to 1000.', historyLimit: 'Recent messages to send, including the current question (1–10).',
  suggestedQuestions: 'Enter up to six questions, one per line.',
}
function bodyFrom(changes, base = {}) {
  const result = { ...base }
  for (const [path, value] of Object.entries(changes)) {
    const [key, child] = path.split('.')
    if (child) result[key] = { ...result[key], [child]: value }
    else if (key === 'suggestedQuestions') result[key] = value.split('\n').map(line => line.trim()).filter(Boolean)
    else result[key] = value
  }
  return result
}
function Editor({ base, setBase, notify }) {
  const [draft, setDraft] = useDraft('chatbot', {})
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [message, setMessage] = useState('')
  const [reply, setReply] = useState('')
  const dirty = Object.keys(draft).length > 0
  useUnsavedChanges(dirty || busy)
  async function action(kind) {
    if (busy) return
    setConfirm(false)
    setBusy(true)
    setErrors({})
    try {
      if (kind === 'test') {
        setReply('')
        const result = await post(endpoint + '/test', { config: bodyFrom(draft,base), message }, { timeout: 35000 })
        setReply(result.reply)
      } else {
        setBase(kind === 'reset' ? await post(endpoint + '/reset') : await patch(endpoint,bodyFrom(draft)))
        setDraft({})
        setReply('')
        notify(kind === 'reset' ? 'Chatbot defaults restored' : 'Chatbot saved','success')
      }
    } catch (error) {
      const fields = handleError(error,notify)
      setErrors(Object.fromEntries(Object.entries(fields).map(([key,value]) => [key.replace(/^config\./,'').replace(/\.\d+$/,''),value])))
    } finally { setBusy(false) }
  }
  function field(path) {
    const [parent,child] = path.split('.')
    const key = child || parent
    const saved = child ? base[parent][child] : base[key]
    const original = Array.isArray(saved) ? saved.join('\n') : saved
    const value = draft[path] ?? original
    function change(next) {
      setDraft(previous => {
        const updated = { ...previous, [path]: next }
        if (next === original) delete updated[path]
        return updated
      })
      setErrors(previous => ({ ...previous, [path]: undefined }))
    }
    const props = { value, onChange: e => change(e.target.value) }
    let control
    if (typeof saved === 'boolean') control = <Toggle checked={value} onChange={e => change(e.target.checked)}/>
    else if (typeof saved === 'number') control = <TextInput type="number" step={key === 'temperature' ? 'any' : 1} value={value} onChange={e => change(e.target.value === '' ? '' : Number(e.target.value))}/>
    else if (choices[key]) control = <Select {...props}>{choices[key].map(item => <option key={item}>{item}</option>)}</Select>
    else if (['greeting','errorMessage','customInstructions','extraFacts','suggestedQuestions'].includes(key)) control = <Textarea {...props}/>
    else control = <TextInput {...props}/>
    const label = key.replace(/([A-Z])/g,' $1').replace(/^./,c => c.toUpperCase())
    return <FormField key={path} label={label} error={errors[path]} hint={hints[key] || 'Include this collection in portfolio facts.'}>{control}</FormField>
  }
  return <><fieldset className="settings-fields" disabled={busy}>
    {Object.entries(groups).map(([group,keys]) => <details key={group} className="panel" open={group === 'General' || keys.some(key => errors[key])}><summary>{group}</summary>{keys.map(field)}</details>)}
    <details className="panel"><summary>Test chat</summary><FormField label="Test message" error={errors.message} hint="Sends the current draft to OpenRouter without saving it."><Textarea value={message} maxLength={500} onChange={e => setMessage(e.target.value)}/></FormField>
      <Button disabled={!message.trim()} onClick={() => action('test')}>Send test</Button><p aria-live="polite">{reply}</p></details>
    <div className="settings-save panel"><Button disabled={!dirty} onClick={() => action('save')}>Save changes</Button>
      <Button onClick={() => setConfirm(true)}>Reset to defaults</Button></div>
  </fieldset>{confirm && <ConfirmDialog title="Reset chatbot to defaults?" onClose={() => setConfirm(false)} onConfirm={() => action('reset')}>This replaces the saved configuration and discards this draft.</ConfirmDialog>}</>
}
export default function Chatbot({ notify }) {
  const [base,setBase] = useState(null)
  const [error,setError] = useState('')
  const [attempt,retry] = useState(0)
  useEffect(() => {
    let active = true
    get(endpoint,{cache:'no-store'}).then(result => { if (active) setBase(result) }).catch(e => {
      if (active) { setError(e.message); handleError(e,notify) }
    })
    return () => { active = false }
  },[attempt,notify])
  if (base) return <Editor base={base} setBase={setBase} notify={notify}/>
  return error ? <p>{error} <Button onClick={() => retry(attempt+1)}>Retry</Button></p> : <Skeleton/>
}
