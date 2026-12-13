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
