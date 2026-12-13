import { CONTACT_EMAIL, playerLinks } from '../../shared/portfolio.mjs'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { SiteContext } from './data/site-context.js'
import NewspaperLayout from './Components/NewspaperLayout.jsx'
import Home from './Components/Home.jsx'
import { origin, title } from './lib/seo.js'
import { httpUrl } from './lib/editorialRecord.js'

const url = origin + '/'
const og = origin + '/og-image.jpg'
const safeJson = value => JSON.stringify(value).replace(/</g, '\\u003c')

export function renderSite(snapshot) {
    const links = playerLinks(snapshot.profile,snapshot.settings)
    const site = {...snapshot,
        profile:{...snapshot.profile,email:CONTACT_EMAIL,socialLinks:[...links.values()]},
        settings:{...snapshot.settings,email:CONTACT_EMAIL,socials:Object.fromEntries([...links].map(([label,url])=>[label.toLowerCase(),url]))},
    }
    const settings = site.settings
    const profile = site.profile
    const description = (settings.heroDescription || profile.introduction || (profile.about || '')).trim() || profile.name
    const person = {
        '@type':'Person', '@id':url+'#person', name:profile.name, url,
        email:CONTACT_EMAIL, sameAs:[...playerLinks(profile,settings).values()],
    }
    const website = {'@type':'WebSite','@id':url+'#website',url,name:'Aswin Raj',publisher:{'@id':person['@id']}}
    const graph = [person, website, ...site.projects.map(project => ({
        '@type':'CreativeWork', '@id':url+'#project-'+encodeURIComponent(project.slug || project._id),
        name:project.title,
        url:httpUrl(project.liveUrl) || undefined, sameAs:httpUrl(project.githubUrl) || undefined,
        author:{'@id':person['@id']},
    }))]
    const head = renderToStaticMarkup(<>
        <title>{title}</title><meta name="description" content={description}/>
        <meta name="robots" content="index, follow"/><link rel="canonical" href={url}/>
        {Object.entries({type:'website',title,description,url,image:og,site_name:'Aswin Raj',locale:'en_IN',
            'image:width':'1200','image:height':'630','image:alt':'Aswin Raj, MERN Stack Developer'}).map(([k,v])=>
            <meta key={k} property={'og:'+k} content={v}/>)}
        {Object.entries({card:'summary_large_image',title,description,image:og}).map(([k,v])=>
            <meta key={k} name={'twitter:'+k} content={v}/>)}
        {settings.profileDisplayMode === 'photo' && profile.imageUrl && <link rel="preload" as="image" href={profile.imageUrl} fetchPriority="high"/>}
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson({'@context':'https://schema.org','@graph':graph})}}/>
    </>)
    const body = renderToString(<SiteContext.Provider value={{site,source:'snapshot',loading:false,error:null}}>
        <NewspaperLayout><Home/></NewspaperLayout>
    </SiteContext.Provider>)
    return {head,body,state:'<script id="public-edition" type="application/json">'+safeJson(site)+'</script>'}
}
