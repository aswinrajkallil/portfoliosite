import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { SiteContext } from './data/site-context.js'
import NewspaperLayout from './Components/NewspaperLayout.jsx'
import Home from './Components/Home.jsx'
import { origin, title, optimizedImage } from './lib/seo.js'
import { httpUrl } from './lib/editorialRecord.js'

const url = origin + '/'
const og = origin + '/og-image.jpg'
const safeJson = value => JSON.stringify(value).replace(/</g, '\\u003c')

export function renderSite(site) {
    const settings = site.settings
    const profile = site.profile
    const description = (settings.heroDescription || profile.introduction || profile.about).trim().split(/\n/)[0]
    const person = {
        '@type':'Person', '@id':url+'#person', name:profile.name, jobTitle:'MERN Stack Developer', url,
        image:profile.imageUrl || undefined,
        sameAs:[settings.socials.github, settings.socials.linkedin].map(httpUrl).filter(Boolean),
        address:{'@type':'PostalAddress',addressLocality:'Kozhikode',addressRegion:'Kerala',addressCountry:'IN'},
        alumniOf:{'@type':'CollegeOrUniversity',name:'University of Calicut'},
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
        {profile.imageUrl && <link rel="preload" as="image" href={optimizedImage(profile.imageUrl,800)} fetchPriority="high"/>}
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson({'@context':'https://schema.org','@graph':graph})}}/>
    </>)
    const body = renderToString(<SiteContext.Provider value={{site,source:'snapshot',loading:false,error:null}}>
        <NewspaperLayout><Home/></NewspaperLayout>
    </SiteContext.Provider>)
    const more = site.projects.length > 4 ? renderToStaticMarkup(<noscript><section><h2>Project archive</h2>{site.projects.map(p=><article key={p._id || p.slug}><h3>{p.title}</h3><p>{p.summary || p.description}</p></article>)}</section></noscript>) : ''
    return {head,body,state:more+'<script id="public-edition" type="application/json">'+safeJson(site)+'</script>'}
}
