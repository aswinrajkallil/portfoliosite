import { useSite } from '../data/useSite.js'

const TechStack = () => {
  const { settings, skills } = useSite();
  return (
      <div className="tech-stack-section">
        <h4 className="section-heading">{settings.techStackTitle}</h4>

        <ul className="tech-stack-list">
            {[...skills].sort((a,b) => a.order - b.order).map(skill => (
              <li className="tech-item" key={skill._id || skill.name}>{skill.name}</li>
            ))}
        </ul>
    </div>
  )
}

export default TechStack
