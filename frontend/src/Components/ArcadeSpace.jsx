import { useEffect, useRef } from 'react'

const stars = Array.from({ length: 100 }, (_, i) => ({
    x: (i * .618034) % 1, y: ((i + 1) ** 1.7 * .37) % 1,
    color: ['#ffffff','#ffd23f','#3de0ff'][i % 3],
}))

export default function ArcadeSpace({ active }) {
    const ref = useRef(null)
    useEffect(() => {
        const canvas = ref.current
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        let frame, last = 0, time = 0, nextRock = 2.5 + Math.random() * 2
        const rocks = []
        // Fast asteroids: streak across the whole screen in a couple of seconds, with a fiery trail.
        // Speeds are in canvas pixels per second; the canvas is drawn 3x bigger, so ~700-1100 screen px/s.
        function spawnRock(w, h) {
            const fromLeft = Math.random() < .5
            rocks.push({
                x: fromLeft ? -12 : w + 12, y: h * (.06 + Math.random() * .55),
                vx: (fromLeft ? 1 : -1) * (240 + Math.random() * 140), vy: (Math.random() - .3) * 60,
                size: 3.5 + Math.random() * 2.5, angle: Math.random() * 6.28,
                spin: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 4), trail: [],
            })
        }
        function step(dt) {
            if (time >= nextRock) {
                for (let n = Math.random() < .3 ? 2 : 1; n > 0; n--) spawnRock(canvas.width, canvas.height)
                nextRock = time + 4 + Math.random() * 4
            }
            for (let i = rocks.length - 1; i >= 0; i--) {
                const r = rocks[i]
                r.trail.push({ x: r.x, y: r.y })
                if (r.trail.length > 9) r.trail.shift()
                r.x += r.vx * dt; r.y += r.vy * dt; r.angle += r.spin * dt
                if (r.x < -40 || r.x > canvas.width + 40 || r.y < -40 || r.y > canvas.height + 40) rocks.splice(i, 1)
            }
        }
        function paint() {
            const w = canvas.width, h = canvas.height
            ctx.clearRect(0, 0, w, h)
            for (const [i,star] of stars.entries()) {
                ctx.globalAlpha = .65 + .35 * Math.sin(time + i)
                ctx.fillStyle = star.color
                ctx.fillRect(Math.floor(star.x*w), Math.floor(star.y*h), 1, 1)
            }
            ctx.globalAlpha = 1
            ctx.save()
            ctx.translate(w * .79, h * .35)
            const r = Math.max(13, Math.min(w,h) * .13)
            ctx.save()
            ctx.beginPath()
            ctx.arc(0,0,r,0,Math.PI*2)
            ctx.clip()
            ctx.fillStyle = '#3a2b86'
            ctx.fillRect(-r,-r,r*2,r*2)
            ctx.fillStyle = '#6850aa'
            for (let y=-r+3;y<r;y+=8) ctx.fillRect(-r,y,2*r,2)
            ctx.restore()
            ctx.strokeStyle = '#ffd23f'
            ctx.beginPath()
            ctx.ellipse(0,0,r*1.65,r*.32,-.31,0,Math.PI*2)
            ctx.stroke()
            ctx.restore()
            for (let i=0;i<5;i++) {
                ctx.save()
                const depth=i%3
                ctx.globalAlpha=.34+depth*.23
                ctx.translate((w*(i+.3)/5+time*(.6+depth*1.4))%(w+20)-10,h*((i*.237+.15)%1))
                ctx.rotate(time*(.023+depth*.014)+i)
                ctx.beginPath()
                for (let j=0;j<8;j++) {
                    const angle=j*Math.PI/4, radius=3+depth*3+2*Math.sin(j*4+i)
                    const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius
                    if(j===0) ctx.moveTo(x,y)
                    else ctx.lineTo(x,y)
                }
                ctx.closePath()
                ctx.fillStyle='#23234d'; ctx.strokeStyle='#7c7aa8'
                ctx.fill(); ctx.stroke(); ctx.restore()
            }
            for (const r of rocks) {
                for (const [i,t] of r.trail.entries()) {
                    const k = (i + 1) / r.trail.length, s = Math.max(1, Math.round(r.size * k * .8))
                    ctx.globalAlpha = .55 * k
                    ctx.fillStyle = k > .6 ? '#ffb15a' : '#ff6a45'
                    ctx.fillRect(Math.round(t.x - s / 2), Math.round(t.y - s / 2), s, s)
                }
                ctx.save()
                ctx.globalAlpha = .95
                ctx.translate(r.x, r.y); ctx.rotate(r.angle)
                ctx.beginPath()
                for (let j = 0; j < 7; j++) {
                    const a = j * Math.PI * 2 / 7, rad = r.size * (.75 + .35 * Math.sin(j * 2.7 + r.size))
                    if (j === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
                    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
                }
                ctx.closePath()
                ctx.fillStyle = '#3a3270'; ctx.strokeStyle = '#cbbcff'
                ctx.fill(); ctx.stroke(); ctx.restore()
            }
            ctx.globalAlpha = 1
        }
        function tick(now) {
            // ~21fps is enough for the slow background; switch to ~60fps while a fast asteroid is flying
            if(now-last>=(rocks.length?15:48)) { const dt=Math.min(now-last,100)/1000; time+=dt; last=now; step(dt); paint() }
            frame=requestAnimationFrame(tick)
        }
        function resize() {
            canvas.width=Math.max(1,Math.ceil(window.innerWidth/3))
            canvas.height=Math.max(1,Math.ceil(window.innerHeight/3))
            paint()
        }
        function sync() {
            cancelAnimationFrame(frame)
            if(active && !document.hidden && !matchMedia('(max-width:768px), (pointer:coarse), (update:slow)').matches && !navigator.connection?.saveData) { last=performance.now(); frame=requestAnimationFrame(tick) }
        }
        resize(); sync()
        function resized() { resize(); sync() }
        window.addEventListener('resize',resized)
        document.addEventListener('visibilitychange',sync)
        return () => { cancelAnimationFrame(frame); window.removeEventListener('resize',resized); document.removeEventListener('visibilitychange',sync) }
    },[active])
    return <canvas id="space" ref={ref} aria-hidden="true" />
}
