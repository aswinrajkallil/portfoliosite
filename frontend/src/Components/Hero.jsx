import { useState } from 'react'
import { useSite } from '../data/useSite.js'
import resume from '../assets/Aswinraj_resume.pdf'
import Social from './Social.jsx'

export default function Hero() {
    const { settings, profile } = useSite()
    const [failedImage, setFailedImage] = useState('')
    const name = settings.heroTitle || profile.name
    const role = settings.heroSubtitle || profile.title
    const introduction = settings.heroDescription || profile.introduction || profile.about
    const image = profile.imageUrl && profile.imageUrl !== failedImage
    async function downloadResume() {
        const link = document.createElement("a");
        const url = settings.resumeUrl || resume;
        let blobUrl;
        if (url !== resume) {
          try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('Download failed');
            blobUrl = URL.createObjectURL(await response.blob());
          } catch {
            window.open(url, '_blank', 'noopener,noreferrer');
            return;
          }
        }
        link.href = blobUrl || resume;
        link.download = "Aswin_Raj_Resume.pdf";
        link.click();
        if (blobUrl) setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    }

    return <div className={image ? 'news-hero with-portrait' : 'news-hero'}>
        <div className="news-byline">
            {role && <p className="news-label">{role}</p>}
            {name && <h2>{name}</h2>}
            {profile.location && <p className="news-location">{profile.location}</p>}
        </div>
        <div className="news-intro">
            {settings.availability === true && <p className="news-available">Available for work</p>}
            {introduction && <p>{introduction}</p>}
            <div className="news-actions">
                <a href="#contact">Let's connect</a>
                <button type="button" onClick={downloadResume}>Download résumé</button>
            </div>
            {(settings.email || Object.values(settings.socials).some(Boolean)) && <Social />}
        </div>
        {image && <figure><img src={profile.imageUrl} alt={profile.name || name || 'Portfolio portrait'}
            onError={() => setFailedImage(profile.imageUrl)} /></figure>}
    </div>
}
