import { useEffect, useState } from 'react'

const drafts = new Map()
const dirtyForms = new Set()
export const clearDrafts = () => drafts.clear()
export function useDraft(key, initial) {
  const [value,setValue] = useState(() => drafts.has(key) ? drafts.get(key) : initial)
  function change(next) {
    const result = typeof next === 'function' ? next(drafts.has(key) ? drafts.get(key) : value) : next
    drafts.set(key,result)
    setValue(result)
  }
  return [value,change]
}
export const canLeave = () => !dirtyForms.size || window.confirm('Discard unsaved changes?')
export function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return
    const key = Symbol()
    dirtyForms.add(key)
    function warn(event) { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload',warn)
    return () => { dirtyForms.delete(key); window.removeEventListener('beforeunload',warn) }
  },[dirty])
}
