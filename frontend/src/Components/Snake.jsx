import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSite } from '../data/useSite.js'
import {
  SiMongodb,
  SiExpress,
  SiReact,
  SiNodedotjs,
  SiJavascript,
  SiGit,
  SiDocker,
  SiGithub,
} from "react-icons/si";

const AnimatedTrack = lazy(() => import('./AnimatedTrack.jsx'))
const logos = [
    { icon: <SiGit />, name: "Git" },
    { icon: <SiDocker />, name: "Docker" },

    { icon: <SiMongodb />, name: "MongoDB" },
    { icon: <SiExpress />, name: "Express" },
    { icon: <SiReact />, name: "React" },
    { icon: <SiNodedotjs />, name: "Node.js" },

    { icon: <SiJavascript />, name: "JavaScript" },
    { icon: <SiGithub />, name: "GitHub" },
];


export default function Snake() {
    const { settings } = useSite()
    const section = useRef(null)
    const [nearby, setNearby] = useState(false)
    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setNearby(true)
                observer.disconnect()
            }
        }, {rootMargin:'400px'})
        observer.observe(section.current)
        return () => observer.disconnect()
    }, [])
    const items = logos.map(({icon,name}) => ({
        name,
        className: ['MongoDB','Express','React','Node.js'].includes(name) ? 'tech-circle mern-circle' : 'tech-circle',
        content: <>{icon}<span className="tech-tooltip">{name}</span></>,
    }))
    const still = <div className="tech-track">{items.map(item =>
        <div key={item.name} className={item.className}>{item.content}</div>)}</div>
    return <div ref={section}>
        <div className="snake-header"><h2>{settings.technologiesTitle}</h2><p>{settings.technologiesDescription}</p></div>
        <div className="tech-snake">
            {nearby ? <Suspense fallback={still}><AnimatedTrack section={section} items={items}/></Suspense> : still}
        </div>
    </div>
}
