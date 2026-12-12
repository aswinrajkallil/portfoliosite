import { useSite } from '../data/useSite.js'

const TechStack = ({ section }) => {
  const { settings, skills } = useSite();
  return (
      <div className="news-skills">
        <h2 className="news-section-title">{section.numeral}. {settings.techStackTitle || section.label}</h2>

        <ul className="tech-stack-list">
            {[...skills].sort((a,b) => a.order - b.order).map(skill => (
              <li className="tech-item" key={skill._id || skill.name}>{skill.name}</li>
            ))}
        </ul>
    </div>
  )
}

export default TechStack
