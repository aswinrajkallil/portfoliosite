import { readFile, writeFile, readdir } from 'node:fs/promises'
import { createServer, loadEnv } from 'vite'

const env = loadEnv('production',process.cwd(),'VITE_')
const endpoint = process.env.VITE_API_URL || env.VITE_API_URL || 'https://api.aswinraj.dev'
const template = await readFile('dist/index.html','utf8')
const fallback = /<!--fallback-->[\s\S]*?<!--end-fallback-->/
const shell = template.replace(fallback, '<div id="root"></div>')
const replaceHead = (doc,content)=>doc.replace(/<!--route-head-->[\s\S]*?<!--end-route-head-->/,()=>content)
const privateHead = (title,path,description)=>'<title>'+title+'</title><meta name="description" content="'+description+'"><meta name="robots" content="noindex,nofollow"><link rel="canonical" href="https://aswinraj.dev/'+path+'">'
await writeFile('dist/admin-shell.html',replaceHead(shell,privateHead('Portfolio administration | Aswin Raj','admin/aswin','Administration for the portfolio of Aswin Raj.')))
await writeFile('dist/404.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Aswin Raj</title><meta name="robots" content="noindex"></head><body><main><h1>Page not found</h1><a href="/">Return to the portfolio</a></main></body></html>')

async function loadSite() {
    if (process.env.PUBLIC_SITE_SNAPSHOT) return JSON.parse(await readFile(process.env.PUBLIC_SITE_SNAPSHOT,'utf8'))
    try {
        return await fetch(new URL('/api/site',endpoint),{signal:AbortSignal.timeout(15000)}).then(response=>{
            if (!response.ok) throw Error('Public site request failed: '+response.status)
            return response.json()
        })
    } catch (error) {
        console.warn('Using static portfolio fallback:', error.message)
        return null
    }
}

const site = await loadSite()
if (!site?.profile?.name || !site.settings || !['projects','skills','experience','education','certificates'].every(k=>Array.isArray(site[k]))) {
    console.warn('No complete site snapshot. Keeping static HTML and the checked-in sitemap.')
} else {
    await prerender(site)
}

async function prerender(site) {
    // Chat settings arrive in the client refresh, never in the serialized edition.
    delete site.chatConfig
    delete site.settings.chatbotGreeting
    site.projects = site.projects.filter(p=>p.published===true)
    site.settings.socials ??= {}
    const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
    try {
        const { renderSite } = await server.ssrLoadModule('/src/prerender.jsx')
        const {head,body,state} = renderSite(site)
        const resume = (await readdir('dist/assets')).find(name=>name.endsWith('.pdf'))
        // React emits an automatic image hint alongside the markup. The document head already preloads the portrait.
        const markup = body.replace(/^<link rel="preload" as="image"[^>]*\/>/,'').replaceAll('/src/assets/Aswinraj_resume.pdf','/assets/'+resume)
        const styleTag = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/)
        if (!styleTag) throw Error('Missing public stylesheet')
        const css = await readFile('dist'+styleTag[1],'utf8')
        const homepage = template.replace(styleTag[0],()=>'<style>'+css+'</style>')
        await writeFile('dist/index.html',replaceHead(homepage,head).replace(fallback,()=>'<div id="root">'+markup+'</div>'+state+'<noscript><p>Aswin Raj K C | Developer Portfolio</p></noscript>'))
        const timestamps = [site.profile,site.settings,...['projects','skills','experience','education','certificates'].flatMap(k=>site[k])].map(r=>Date.parse(r.updatedAt)).filter(Number.isFinite)
        const sitemap = await readFile('public/sitemap.xml','utf8')
        timestamps.push(Date.parse(sitemap.match(/<lastmod>([^<]+)/)[1]))
        await writeFile('dist/sitemap.xml',sitemap.replace(/<lastmod>.*?<\/lastmod>/,'<lastmod>'+new Date(Math.max(...timestamps)).toISOString()+'</lastmod>'))
    } finally { await server.close() }
}
