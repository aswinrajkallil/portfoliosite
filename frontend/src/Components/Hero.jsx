import { useSite } from '../data/useSite.js'
import resume from '../assets/Aswinraj_resume.pdf'

const Hero = () => {
  const { settings } = useSite();
  return (
    <div>
      <div className="hero-content">
        {settings.availability && <span className="availability-badge">
            • Available to Work
        </span>}

        <h1 className="hero-title">{settings.heroTitle}</h1>

        <h3 className="hero-subtitle">{settings.heroSubtitle}</h3>

        <p className="hero-description">{settings.heroDescription}</p>

        <div className="hero-actions">
            {/* Contact Button */}
            <button
            className="btn btn-primary"
            onClick={() => {
                document
                .getElementById("contact")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            >
            Let's Connect
            </button>

            {/* Resume Button */}
            <button className="btn btn-secondary" 
            onClick={async () => {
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
            }}>
                Download Resume
            </button>
        </div>
    </div>
    </div>
  )
}

export default Hero
