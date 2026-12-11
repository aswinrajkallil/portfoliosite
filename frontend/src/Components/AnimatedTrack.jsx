import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'

export default function AnimatedTrack({section,items}) {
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

    return <motion.div ref={track} className="tech-track" style={{x:reduced ? 0 : x}}>
        {(reduced ? items : [...items,...items,...items]).map((item,index) =>
            <motion.div key={index} className={item.className}
                animate={{y:inView && !reduced ? [0,-(5+(index%4)*5),0] : 0}}
                transition={{duration:3+(index%3),repeat:inView && !reduced ? Infinity : 0,ease:'easeInOut'}}
                whileHover={reduced ? undefined : {scale:1.1}}>
                {item.content}
            </motion.div>)}
    </motion.div>
}
