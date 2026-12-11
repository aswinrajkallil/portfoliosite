import { useSite } from '../data/useSite.js'
import { FaGithub, FaLinkedin, FaInstagram } from "react-icons/fa";
import "./Footer.css";

const Footer = () => {
  const { settings } = useSite();
  return (
    <footer className="footer">
      <div className="footer-content">

        <h3 className="footer-logo">{settings.footerName}</h3>

        <p className="footer-text">{settings.footerTagline}</p>

        <div className="footer-socials">
          {settings.socials.github && <a
            href={settings.socials.github}
            target="_blank"
            rel="noreferrer"
          >
            <FaGithub />
          </a>}

          {settings.socials.linkedin && <a
            href={settings.socials.linkedin}
            target="_blank"
            rel="noreferrer"
          >
            <FaLinkedin />
          </a>}

          {settings.socials.instagram && <a
            href={settings.socials.instagram}
            target="_blank"
            rel="noreferrer"
          >
            <FaInstagram />
          </a>}
        </div>

        <div className="footer-line"></div>

        <p className="footer-copy">{settings.copyrightText}</p>

      </div>
    </footer>
  );
};

export default Footer;
