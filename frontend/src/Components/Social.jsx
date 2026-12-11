import { useSite } from '../data/useSite.js'
import { httpUrl } from '../lib/editorialRecord.js'
import { FaLinkedin, FaGithub, FaInstagram } from 'react-icons/fa';
import { MdEmail } from 'react-icons/md';

const Social = () => {
  const { settings } = useSite();
  return (
    <div className="social-section">
    {settings.connectTitle && <h3 className="section-heading">{settings.connectTitle}</h3>}

    <div className="social-links">
        {httpUrl(settings.socials.linkedin) && <a
            className="social-link"
            href={httpUrl(settings.socials.linkedin)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
        >
            <FaLinkedin />
        </a>}

        {httpUrl(settings.socials.github) && <a
            className="social-link"
            href={httpUrl(settings.socials.github)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
        >
            <FaGithub />
        </a>}

        {httpUrl(settings.socials.instagram) && <a
            className="social-link"
            href={httpUrl(settings.socials.instagram)}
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
