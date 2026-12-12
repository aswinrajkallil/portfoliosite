import { useState } from 'react'
import { useSite } from '../data/useSite.js'
import { optimizedImage } from '../lib/seo.js'
import { httpUrl } from '../lib/editorialRecord.js'

export default function Hero() {
    const { settings, profile, projects } = useSite()
    const [failedImage, setFailedImage] = useState('')
    const name = settings.heroTitle || profile.name
    const role = settings.heroSubtitle || profile.title
    const introduction = settings.heroDescription || profile.introduction || profile.about
    const image = profile.imageUrl && profile.imageUrl !== failedImage
    const github = httpUrl(settings.socials.github)

    return <section id="about" className={image ? 'news-hero with-portrait' : 'news-hero'}>
        <div className="news-byline">
            <p className="news-greeting">Hello, I'm</p>
            {name && <h2>{name}</h2>}
            {role && <p className="news-label">{role}</p>}
            {introduction && <p className="news-intro">{introduction}</p>}
            <div className="news-actions">
                {projects.some(project => project.published) && <a href="#projects">View Projects</a>}
                <a href="#contact">Contact Me</a>
            </div>
            {(github || settings.email) && <div className="news-social">
                {github && <a href={github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
                {settings.email && <a href={'mailto:' + settings.email}>Email</a>}
            </div>}
            {profile.location && <p className="news-location">{profile.location}</p>}
            {/* {settings.availability === true && <p className="news-available">Available for work</p>} */}
        </div>
        {image && <aside><figure>
            <img src={optimizedImage(profile.imageUrl,800)} width={400} height={500} fetchPriority="high" alt={(profile.name || name) + ", MERN stack developer in Kozhikode"}
                onError={() => setFailedImage(profile.imageUrl)} />
            <figcaption>Aswin Raj K C — Kozhikode, Kerala, India</figcaption>
        </figure></aside>}
    </section>
}
