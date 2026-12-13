import { useEffect, useRef } from 'react'

export default function RocketCursor({active}) {
    const ref = useRef(null)
    useEffect(() => {
        if (!active) return
        const cursor = ref.current, root = cursor.closest('.portfolio-public')
        const fine = matchMedia('(pointer:fine) and (hover:hover)')
        let idleTimer, frame, point, x, y, scale = 1, interactive = false
        function hide() {
            clearTimeout(idleTimer)
            cancelAnimationFrame(frame)
            frame = undefined
            root.classList.remove('rocket-cursor')

        }
        function reset() { point = null; hide() }
        function paint() {
            frame = undefined
            x += (point.x-x)*.65
            y += (point.y-y)*.65
            const target = interactive ? 1.3 : 1
            scale += (target-scale)*.35
            cursor.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`
            if (Math.abs(point.x-x)+Math.abs(point.y-y)+Math.abs(scale-target)>.015) frame=requestAnimationFrame(paint)
        }
        function update(target) {
            if (!point || document.hidden || !fine.matches || !root.contains(target) ||
                target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog[open]')) return hide()
            interactive = Boolean(target.closest('a[href],button,[role="button"],summary'))
            if (!root.classList.contains('rocket-cursor')) { x=point.x; y=point.y }

            root.classList.add('rocket-cursor')
            if (frame===undefined) frame=requestAnimationFrame(paint)
        }
        function move(e) {
            if (e.pointerType==='touch') return reset()
            point={x:e.clientX,y:e.clientY}
            update(e.target)
            cursor.classList.remove('idle')
            clearTimeout(idleTimer)
            idleTimer=setTimeout(()=>cursor.classList.add('idle'),90)
        }
        function hitTest() { if(point) update(document.elementFromPoint(point.x,point.y)) }
        const listeners=[[root,'pointermove',move],[root,'pointerover',move],[root,'pointerleave',reset],
            [window,'blur',reset],[window,'resize',hitTest],[document,'scroll',hitTest,true],
            [document,'visibilitychange',reset],[fine,'change',reset]]
        listeners.forEach(([el,type,fn,capture])=>el.addEventListener(type,fn,capture))
        return () => { reset(); listeners.forEach(([el,type,fn,capture])=>el.removeEventListener(type,fn,capture)) }
    },[active])
    return <svg ref={ref} id="rocket-pointer" aria-hidden="true" viewBox="0 0 28 32">
        <path fill="#ff5a5a" d="M5 10 1 18l7-1 8 9 1-8Z"/>
        <path fill="#f4f1e1" d="m1 1 12 6 7 12-7 3L5 13Z"/>
        <path fill="#ff5a5a" d="m1 1 8 4-5 4Z"/><circle cx="11" cy="12" r="3" fill="#3de0ff"/>
        <g className="exhaust-smoke" fill="#94a3b8"><circle cx="19" cy="23" r="2"/><circle cx="23" cy="20" r="1.5"/></g>
        <path className="exhaust-flame" fill="#ffd23f" d="m15 22 5-3 5 10Z"/>
    </svg>
}
