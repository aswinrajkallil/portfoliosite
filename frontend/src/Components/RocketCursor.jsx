import { useEffect, useRef } from 'react'

// Places where the normal system cursor must stay visible (typing, pickers, open dialogs).
const NATIVE_CURSOR = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog[open]'

export default function RocketCursor({ active }) {
    const ref = useRef(null)
    useEffect(() => {
        if (!active) return
        const canvas = ref.current, ctx = canvas.getContext('2d')
        if (!ctx) return
        const root = canvas.closest('.portfolio-public')
        const fine = window.matchMedia('(pointer:fine)')
        let frame, x, y, angle = -.7, aim = angle, speed = 0, moved = 0, last = 0
        let px, py, inside = false, recheckFrame
        const particles = []
        function stop() {
            cancelAnimationFrame(frame)
            frame = undefined; x = undefined; particles.length = 0
            root.classList.remove('rocket-cursor')
            ctx.clearRect(0,0,canvas.width,canvas.height)
        }
        function leave() { inside = false; stop() }
        function draw(now) {
            frame = requestAnimationFrame(draw)
            // 12ms (not 16) so normal 60Hz frame-time jitter never skips a frame; 120Hz+ screens still draw at ~60fps
            if (now-last < 12) return
            const dt = Math.min(3,(now-last)/16)
            last = now
            // turn smoothly toward the direction of travel instead of snapping on every mouse event
            angle += Math.atan2(Math.sin(aim-angle),Math.cos(aim-angle))*Math.min(1,.4*dt)
            const moving = now-moved <= 90
            const cos = Math.cos(angle), sin = Math.sin(angle)
            ctx.clearRect(0,0,canvas.width,canvas.height)
            particles.push({x:x-18*cos, y:y-18*sin,
                dx:moving ? -cos*2+Math.random()-.5 : Math.random()-.5,
                dy:moving ? -sin*2+Math.random()-.5 : -1,
                life:moving ? 12 : 23, size:moving ? 3 : 4,
                color:(moving ? ['#ffd23f','#ff5a5a'] : ['#cbd5e1','#94a3b8'])[Math.floor(Math.random()*2)]})
            for (let i=particles.length-1;i>=0;i--) {
                const p=particles[i]
                p.life-=dt
                if(p.life<=0) { particles.splice(i,1); continue }
                p.x+=p.dx*dt; p.y+=p.dy*dt
                ctx.globalAlpha=Math.min(1,p.life/15)
                ctx.fillStyle=p.color; ctx.fillRect(Math.round(p.x),Math.round(p.y),p.size,p.size)
            }
            ctx.globalAlpha=1; ctx.save(); ctx.translate(x,y); ctx.rotate(angle)
            function triangle(color,ax,ay,bx,by,cx,cy) {
                ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.lineTo(cx,cy); ctx.closePath(); ctx.fill()
            }
            if(moving) triangle('#ffd23f',-16,-3,-16-Math.min(24,6+speed),0,-16,3)
            triangle('#ff5a5a',-17,-10,-7,0,-17,10)
            ctx.fillStyle='#f4f1e1'; ctx.fillRect(-17,-4,12,8)
            triangle('#ff5a5a',-5,-4,0,0,-5,4)
            ctx.fillStyle='#3de0ff'; ctx.fillRect(-10,-2,3,3); ctx.restore()
        }
        function start() {
            root.classList.add('rocket-cursor'); moved = last = performance.now(); frame = requestAnimationFrame(draw)
        }
        function move(event) {
            if (event.pointerType==='touch') return leave()
            px = event.clientX; py = event.clientY; inside = true
            if (!fine.matches || document.hidden || event.target.closest?.(NATIVE_CURSOR)) return stop()
            if(x!==undefined) {
                const dx=px-x,dy=py-y
                // ignore sub-3px wiggles so the nose doesn't flick around when moving slowly
                if(dx*dx+dy*dy>=9) aim=Math.atan2(dy,dx)
                speed=Math.hypot(dx,dy)
            }
            x=px; y=py; moved=performance.now()
            if(frame===undefined) start()
        }
        // When the page scrolls under a still mouse, whatever is under the pointer changes (e.g. a text box
        // slides under it). Re-check so the system cursor comes back there and the rocket returns elsewhere.
        function recheck() {
            recheckFrame = undefined
            if (!inside) return
            const el = document.elementFromPoint(px,py)
            if (!fine.matches || document.hidden || !el || !root.contains(el) || el.closest(NATIVE_CURSOR)) return stop()
            if (frame===undefined) { x=px; y=py; start() }
        }
        function scheduleRecheck() { if (recheckFrame===undefined) recheckFrame = requestAnimationFrame(recheck) }
        function resize() { canvas.width=window.innerWidth; canvas.height=window.innerHeight }
        resize()
        root.addEventListener('pointermove',move); root.addEventListener('pointerleave',leave)
        window.addEventListener('resize',resize); window.addEventListener('blur',leave)
        fine.addEventListener('change',leave); document.addEventListener('visibilitychange',leave)
        document.addEventListener('scroll',scheduleRecheck,{capture:true,passive:true})
        return () => {
            cancelAnimationFrame(recheckFrame)
            leave(); root.removeEventListener('pointermove',move); root.removeEventListener('pointerleave',leave)
            window.removeEventListener('resize',resize); window.removeEventListener('blur',leave)
            fine.removeEventListener('change',leave); document.removeEventListener('visibilitychange',leave)
            document.removeEventListener('scroll',scheduleRecheck,{capture:true})
        }
    },[active])
    return <canvas id="cursor-canvas" ref={ref} aria-hidden="true" />
}
