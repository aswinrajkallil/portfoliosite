import {compareMedia,eligibility} from '../../src/services/mediaLifecycle.js'

// Offline only. The provider is an in-memory set. No production adapter is accepted.
export function deletionRehearsal(asset,readReferences,now,days) {
  const provider=new Set([String(asset._id)])
  const history=[]
  function check() {
    try {
      const {rows}=compareMedia([asset],readReferences())
      return eligibility(asset,rows[0],now,days)
    } catch {return 'reference inspection failed'}
  }
  return {provider,history,run(beforeFinalCheck=()=>{}) {
    if (!provider.has(String(asset._id))) return 'deleted'
    let result=check()
    if (result!=='eligible for review') return result
    history.push('deletion_pending')
    beforeFinalCheck()
    result=check()
    if (result!=='eligible for review') {history.push('rejected');return result}
    provider.delete(String(asset._id))
    history.push('deleted')
    return 'deleted'
  }}
}
