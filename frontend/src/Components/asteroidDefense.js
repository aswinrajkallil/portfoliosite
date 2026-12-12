export const WIDTH = 660, HEIGHT = 360, TARGET = 600
const circle = 2 * Math.PI
const radii = [11,20,34], points = [200,150,100]
const wrap = (n,size) => (n % size + size) % size

function rock(size, x = Math.random()*WIDTH, y = Math.random() < .5 ? 8 : HEIGHT-8) {
    const angle = Math.random()*circle, speed = 26 + Math.random()*18 + (2-size)*12
    return { x,y,size,r:radii[size], vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed,
        angle, spin:Math.random()-.5, edges:Array.from({length:10},()=>.82+Math.random()*.28) }
}

export function newDefense() {
    return { ship:{x:WIDTH/2,y:HEIGHT/2,vx:0,vy:0,angle:-Math.PI/2,shield:1.6}, score:0,hull:100,
        rocks:Array.from({length:6},(_,i)=>rock(i<4?2:1)), shots:[], sparks:[], cooldown:0, time:0 }
}
function fly(object,dt) {
    object.x=wrap(object.x+object.vx*dt,WIDTH)
    object.y=wrap(object.y+object.vy*dt,HEIGHT)
}
function distance(a,b) {
    const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y)
    return Math.hypot(Math.min(dx,WIDTH-dx),Math.min(dy,HEIGHT-dy))
}
function burst(game,x,y) {
    for(let i=0;i<14;i++) {
        const a=Math.random()*circle,speed=20+Math.random()*105
        game.sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.2+Math.random()*.25})
    }
}

export function advanceDefense(game,input,dt,sfx) {
    const ship=game.ship
    game.time+=dt
    if(input.aim) ship.angle=Math.atan2(input.aim.y-ship.y,input.aim.x-ship.x)
    ship.angle+=(Number(input.right)-Number(input.left))*4.5*dt
    const thrust=(Number(input.up)-Number(input.down)*.65)*180
    const drag=Math.exp(-.65*dt)
    ship.vx=(ship.vx+Math.cos(ship.angle)*thrust*dt)*drag
    ship.vy=(ship.vy+Math.sin(ship.angle)*thrust*dt)*drag
    ship.shield=Math.max(0,ship.shield-dt)
    fly(ship,dt)
    game.cooldown-=dt
    if(input.fire && game.cooldown<=0) {
        const c=Math.cos(ship.angle),s=Math.sin(ship.angle)
        game.shots.push({x:wrap(ship.x+14*c,WIDTH),y:wrap(ship.y+14*s,HEIGHT),vx:380*c+ship.vx,vy:380*s+ship.vy,life:1.3})
        game.cooldown=.17
        sfx.laser()
    }
    for(const a of game.rocks) { fly(a,dt); a.angle+=a.spin*dt }
    for(const shot of game.shots) {
        fly(shot,dt); shot.life-=dt
        const index=game.rocks.findIndex(a=>distance(a,shot)<a.r)
        if(index<0 || shot.life<=0) continue
        const [hit]=game.rocks.splice(index,1)
        shot.life=0
        game.score+=points[hit.size]
        burst(game,hit.x,hit.y); sfx.boom(hit.size===2)
        if(hit.size) game.rocks.push(rock(hit.size-1,hit.x,hit.y),rock(hit.size-1,hit.x,hit.y))
        if(game.score>=TARGET) return 'won'
    }
    game.shots=game.shots.filter(s=>s.life>0)
    while(game.rocks.length<4) game.rocks.push(rock(2))
    if(!ship.shield && game.rocks.some(a=>distance(a,ship)<a.r+8)) {
        game.hull=Math.max(0,game.hull-35)
        burst(game,ship.x,ship.y); sfx.boom(true)
        Object.assign(ship,{x:WIDTH/2,y:HEIGHT/2,vx:0,vy:0,shield:1.8})
        if(!game.hull) return 'failed'
    }
    for(const p of game.sparks) {fly(p,dt); p.life-=dt}
    game.sparks=game.sparks.filter(p=>p.life>0)
    return 'playing'
}

function polygon(ctx,fill,coords) {
    ctx.fillStyle=fill;ctx.beginPath()
    coords.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    ctx.closePath();ctx.fill()
}
export function drawDefense(ctx,game,thrust) {
    ctx.fillStyle='#040410';ctx.fillRect(0,0,WIDTH,HEIGHT)
    ctx.fillStyle='#8492b9'
    for(let i=1;i<=65;i++) ctx.fillRect((i*191)%WIDTH,(i*i*13)%HEIGHT,1.5,1.5)
    for(const a of game.rocks) {
        ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle)
        const shade=ctx.createLinearGradient(-a.r,-a.r,a.r,a.r)
        shade.addColorStop(0,'#aaa5b6');shade.addColorStop(.5,'#504b65');shade.addColorStop(1,'#232335')
        polygon(ctx,shade,a.edges.map((r,i)=>[Math.cos(i*circle/10)*r*a.r,Math.sin(i*circle/10)*r*a.r]))
        ctx.strokeStyle='#92899d';ctx.stroke()
        for(const [x,y,r] of [[-.35,-.15,.2],[.25,.3,.26],[.3,-.4,.12]]) {
            ctx.fillStyle='#393547';ctx.beginPath();ctx.arc(x*a.r,y*a.r,r*a.r,0,circle);ctx.fill()
        }
        ctx.restore()
    }
    ctx.strokeStyle='#3de0ff';ctx.lineWidth=3
    for(const p of game.shots){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.022,p.y-p.vy*.022);ctx.stroke()}
    ctx.lineWidth=1;ctx.fillStyle='#ffd23f'
    for(const p of game.sparks) ctx.fillRect(p.x,p.y,3,3)
    const ship=game.ship
    if(ship.shield && Math.floor(game.time*12)%2) return
    ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.angle)
    const flame=(thrust?13:4)+3*Math.sin(game.time*48)
    polygon(ctx,'#ffd23f',[[-9,-3],[-10-flame,0],[-9,3]])
    polygon(ctx,'#9daac3',[[15,0],[-12,-12],[-8,-2],[-8,2],[-12,12]])
    polygon(ctx,'#ff5a5a',[[-12,-12],[-6,-9],[-8,-5]])
    polygon(ctx,'#ff5a5a',[[-12,12],[-6,9],[-8,5]])
    polygon(ctx,'#f4f1e1',[[15,0],[-8,-4],[-9,0],[-8,4]])
    polygon(ctx,'#3de0ff',[[8,0],[0,-2],[-3,0],[0,2]])
    ctx.restore()
}
