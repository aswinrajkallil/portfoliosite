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
        let frame, last = 0, time = 0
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
                ctx.translate((w*(i+.3)/5+time*(1+i*.2))%(w+20)-10,h*((i*.237+.15)%1))
                ctx.rotate(time*.04+i)
                ctx.beginPath()
                for (let j=0;j<8;j++) {
                    const angle=j*Math.PI/4, radius=4+i+2*Math.sin(j*4+i)
                    const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius
                    if(j===0) ctx.moveTo(x,y)
                    else ctx.lineTo(x,y)
                }
                ctx.closePath()
                ctx.fillStyle='#23234d'; ctx.strokeStyle='#7c7aa8'
                ctx.fill(); ctx.stroke(); ctx.restore()
            }
            const shipX = (time % 34)*((w+16)/7)-12
            if(shipX<w) {
                ctx.fillStyle='#3de0ff'; ctx.fillRect(shipX,h*.22,7,2)
                ctx.fillStyle='#f4f1e1'; ctx.fillRect(shipX+2,h*.22-2,3,2)
                ctx.fillStyle='#ff5a5a'; ctx.fillRect(shipX-3,h*.22,3,1)
            }
        }
        function tick(now) {
            if(now-last>=48) { time+=Math.min(now-last,100)/1000; last=now; paint() }
            frame=requestAnimationFrame(tick)
        }
        function resize() {
            canvas.width=Math.max(1,Math.ceil(window.innerWidth/3))
            canvas.height=Math.max(1,Math.ceil(window.innerHeight/3))
            paint()
        }
        function sync() {
            cancelAnimationFrame(frame)
            if(active && !document.hidden) { last=performance.now(); frame=requestAnimationFrame(tick) }
        }
        resize(); sync()
        window.addEventListener('resize',resize)
        document.addEventListener('visibilitychange',sync)
        return () => { cancelAnimationFrame(frame); window.removeEventListener('resize',resize); document.removeEventListener('visibilitychange',sync) }
    },[active])
    return <canvas id="space" ref={ref} aria-hidden="true" />
}
