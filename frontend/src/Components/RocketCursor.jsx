import { useEffect, useRef } from 'react'

export default function RocketCursor({ active }) {
    const ref = useRef(null)
    useEffect(() => {
        if (!active) return
        const canvas = ref.current, ctx = canvas.getContext('2d')
        if (!ctx) return
        const root = canvas.closest('.portfolio-public')
        const fine = window.matchMedia('(pointer:fine)')
        let frame, x, y, angle = -.7, speed = 0, moved = 0, last = 0
        const particles = []
        function stop() {
            cancelAnimationFrame(frame)
            frame = undefined; x = undefined; particles.length = 0
            root.classList.remove('rocket-cursor')
            ctx.clearRect(0,0,canvas.width,canvas.height)
        }
        function draw(now) {
            frame = requestAnimationFrame(draw)
            if (now-last < 16) return
            const dt = Math.min(3,(now-last)/16)
            last = now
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
        function move(event) {
            if (!fine.matches || document.hidden || event.pointerType==='touch' || event.target.closest?.('dialog[open]')) return stop()
            const nx=event.clientX, ny=event.clientY
            if(x!==undefined) {
                const dx=nx-x,dy=ny-y
                if(dx || dy) angle=Math.atan2(dy,dx)
                speed=Math.hypot(dx,dy)
            }
            x=nx; y=ny; moved=performance.now()
            if(frame===undefined) {
                root.classList.add('rocket-cursor'); last=moved; frame=requestAnimationFrame(draw)
            }
        }
        function resize() { canvas.width=window.innerWidth; canvas.height=window.innerHeight }
        resize()
        root.addEventListener('pointermove',move); root.addEventListener('pointerleave',stop)
        window.addEventListener('resize',resize); window.addEventListener('blur',stop)
        fine.addEventListener('change',stop); document.addEventListener('visibilitychange',stop)
        return () => {
            stop(); root.removeEventListener('pointermove',move); root.removeEventListener('pointerleave',stop)
            window.removeEventListener('resize',resize); window.removeEventListener('blur',stop)
            fine.removeEventListener('change',stop); document.removeEventListener('visibilitychange',stop)
        }
    },[active])
    return <canvas id="cursor-canvas" ref={ref} aria-hidden="true" />
}
