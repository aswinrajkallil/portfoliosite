let generation=0
let cache
export function invalidate() {
  generation++
  cache=undefined
}
export async function cachedPrompt(load) {
  if (cache && Date.now()<cache.until) return cache
  const version=generation
  const value=await load()
  if (version===generation) cache={...value,until:Date.now()+300000}
  return value
}
