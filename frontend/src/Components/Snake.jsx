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
import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";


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

const Snake = () => {
  const { settings } = useSite();
  const section = useRef(null)
  const track = useRef(null)
  const inView = useInView(section)
  const reduced = useReducedMotion()
  const [travel, setTravel] = useState(0)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -travel])

  useEffect(() => {
    if (reduced) return
    const row = track.current
    const viewport = row.parentElement
    const measure = () => setTravel(Math.max(0, row.scrollWidth - viewport.clientWidth))
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    observer.observe(viewport)
    measure()
    return () => observer.disconnect()
  }, [reduced])
  return (
    <div ref={section}>
      <div className="snake-header">
        <h2>{settings.technologiesTitle}</h2>
        <p>{settings.technologiesDescription}</p>
    </div>

    <div className="tech-snake">
        <motion.div
            className="tech-track"
            ref={track}
            style={{ x: reduced ? 0 : x }}
        >
            {(reduced ? logos : [...logos, ...logos, ...logos]).map((item, index) => (
                <motion.div
                    key={index}
                    className={`tech-circle ${
                        ["MongoDB", "Express", "React", "Node.js"].includes(
                            item.name
                        )
                            ? "mern-circle"
                            : ""
                    }`}
                    animate={{
                        y: inView && !reduced ? [0, -(5 + (index % 4) * 5), 0] : 0,
                    }}
                    transition={{
                        duration: 3 + (index % 3),
                        repeat: inView && !reduced ? Infinity : 0,
                        ease: "easeInOut",
                    }}
                    whileHover={reduced ? undefined : {
                        scale: 1.1,
                    }}
                >
                    {item.icon}

                    <span className="tech-tooltip">
                        {item.name}
                    </span>
                </motion.div>
            ))}
        </motion.div>
    </div>
    </div>
  )
}

export default Snake
