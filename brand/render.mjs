import {createCanvas,Path2D} from '@napi-rs/canvas'
import fs from 'node:fs'
import {draw} from '../src/art.js'
const root='brand/'
function backdrop(c,w,h){
 const g=c.createLinearGradient(0,0,w,h)
 g.addColorStop(0,'#114b3e');g.addColorStop(.6,'#062f29');g.addColorStop(1,'#021d1b')
 c.fillStyle=g;c.fillRect(0,0,w,h)
}
function mark(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s/100,s/100)
 const gold=c.createLinearGradient(0,10,0,88)
 gold.addColorStop(0,'#fff2c7');gold.addColorStop(.6,'#eaca88');gold.addColorStop(1,'#c19049')
 const mint=c.createLinearGradient(0,10,0,88)
 mint.addColorStop(0,'#f4fff2');mint.addColorStop(.7,'#b6e6d1');mint.addColorStop(1,'#60bf9b')
 for(const [d,col] of [
 ['M2 14H20L40 64L31 87Z',mint],
 ['M30 14H48L68 64L59 87Z',gold],
 ['M58 14H76L82 29L73 52Z',mint],
 ['M95 4Q95 15 106 17Q95 19 94 31Q92 19 81 17Q92 15 95 4Z',gold]
 ]){c.fillStyle=col;c.fill(new Path2D(d))}
 c.restore()
}
for(const size of [32,180,192,512,1024]){
 const canvas=createCanvas(size,size),c=canvas.getContext('2d')
 backdrop(c,size,size)
 const m=size===32?0.85:0.68
 mark(c,size*(.5-.51*m),size*(.5-.495*m),size*m)
 fs.writeFileSync(root+(size===180?'apple-touch-icon':'workforge-'+size)+'.png',canvas.toBuffer('image/png'))
}
const canvas=createCanvas(1200,630),c=canvas.getContext('2d')
backdrop(c,1200,630)
const art=createCanvas(1280,1040)
draw(art);c.drawImage(art,546,45,667,542)
mark(c,70,69,72)
c.fillStyle='#fff6e3';c.font='bold 20px Arial';c.fillText('B A R R O S',165,112)
c.font='100px Georgia';c.fillText('WorkForge',65,282)
c.fillStyle='#efce90';c.fillRect(72,329,78,2)
c.font='italic 48px Georgia';c.fillStyle='#bde6ce'
c.fillText('Learn to direct',70,419);c.fillText('intelligence.',70,474)
c.font='bold 17px Arial';c.fillStyle='#e5d3a4';c.fillText('THE AI OPERATOR’S STUDIO',72,562)
fs.writeFileSync(root+'workforge-social.png',canvas.toBuffer('image/png'))
