import { useSite } from '../data/useSite.js'
import { FaLinkedin, FaGithub, FaInstagram } from 'react-icons/fa';
import { MdEmail } from 'react-icons/md';

const Social = () => {
  const { settings } = useSite();
  return (
    <div className="social-section">
    <h4 className="section-heading">{settings.connectTitle}</h4>

    <div className="social-links">
        {settings.socials.linkedin && <a
            className="social-link"
            href={settings.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
        >
            <FaLinkedin />
        </a>}

        {settings.socials.github && <a
            className="social-link"
            href={settings.socials.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
        >
            <FaGithub />
        </a>}

        {settings.socials.instagram && <a
            className="social-link"
            href={settings.socials.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
        >
            <FaInstagram />
        </a>}

        {settings.email && <a
            className="social-link"
            href={"mailto:" + settings.email}
            aria-label="Email"
        >
            <MdEmail />
        </a>}
        </div>
    </div>      

  )
}

export default Social
