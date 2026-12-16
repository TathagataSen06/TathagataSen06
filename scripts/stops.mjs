// Run with Node 22+. Each stop has a wide and a compact composition.
// The project tiles use the same coordinate system and pixel canvas as the train.
import { writeFileSync, mkdirSync } from 'node:fs'
import { pixelLayer } from './pixels.mjs'
const destination = new URL('../assets/stops/', import.meta.url)
mkdirSync(destination,{recursive:true})
const save = (name,src) => writeFileSync(new URL(name+'.svg',destination),src+'\n')

let state = 100
const random = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296
const int = (a,b) => a + Math.floor(random()*(b-a+1))
const pick = a => a[int(0,a.length-1)]
const { round, cos, sin, PI } = Math
const cream='fff1d0', gold='ffc675', night='15122c', dark='241837'

const letters={
  A:'..###../.##.##./##...##/##...##/#######/##...##/##...##/##...##/##...##',
  B:'######./##...##/##...##/##...##/######./##...##/##...##/##...##/######.',
  D:'#####../##..##./##...##/##...##/##...##/##...##/##...##/##..##./#####..',
  F:'#######/##...../##...../##...../######./##...../##...../##...../##.....',
  G:'.#####./##...##/##...../##...../##.####/##...##/##...##/##...##/.#####.',
  L:'##..../##..../##..../##..../##..../##..../##..../##..../######',
  M:'##.....##/###...###/####.####/##.###.##/##..#..##/##.....##/##.....##/##.....##/##.....##',
  N:'##...##/###..##/####.##/####.##/##.####/##.####/##..###/##...##/##...##',
  O:'.#####./##...##/##...##/##...##/##...##/##...##/##...##/##...##/.#####.',
  P:'######./##...##/##...##/##...##/######./##...../##...../##...../##.....',
  R:'######./##...##/##...##/##...##/######./##.##../##..##./##...##/##...##',
  S:'.#####./##...##/##...../##...../.#####./.....##/.....##/##...##/.#####.',
  T:'########/########/...##.../...##.../...##.../...##.../...##.../...##.../...##...',
  a:'....../....../.####./....##/.#####/##..##/##..##/##..##/.#####',
  b:'##..../##..../#####./##..##/##..##/##..##/##..##/##..##/#####.',
  c:'....../....../.####./##..##/##..../##..../##..../##..##/.####.',
  d:'....##/....##/.#####/##..##/##..##/##..##/##..##/##..##/.#####',
  e:'....../....../.####./##..##/##..##/######/##..../##...#/.####.',
  f:'..###/.##../#####/.##../.##../.##../.##../.##../.##..',
  g:'....../....../.#####/##..##/##..##/##..##/##..##/##..##/.#####/....##/.####.',
  h:'##..../##..../#####./##..##/##..##/##..##/##..##/##..##/##..##',
  i:'##/../##/##/##/##/##/##/##',
  j:'...##/...../...##/...##/...##/...##/...##/...##/...##/##.##/.###.',
  k:'##..../##..../##..##/##.##./####../####../##.##./##..##/##..##',
  l:'##/##/##/##/##/##/##/##/##',
  m:'........./........./####.###./##.###.##/##..##.##/##..##.##/##..##.##/##..##.##/##..##.##',
  n:'....../....../#####./##..##/##..##/##..##/##..##/##..##/##..##',
  o:'....../....../.####./##..##/##..##/##..##/##..##/##..##/.####.',
  p:'....../....../#####./##..##/##..##/##..##/##..##/##..##/#####./##..../##....',
  r:'...../...../##.##/###../##.../##.../##.../##.../##...',
  s:'....../....../.#####/##..../##..../.####./....##/....##/#####.',
  t:'.##../.##../#####/.##../.##../.##../.##../.##../..###',
  u:'....../....../##..##/##..##/##..##/##..##/##..##/##..##/.#####',
  v:'....../....../##..##/##..##/##..##/##..##/##..##/.####./..##..',
  y:'....../....../##..##/##..##/##..##/##..##/##..##/##..##/.#####/....##/.####.',
  ' ':'...'
}
function bitmap(s,x,y,scale,color=cream) {
  const w = [...s].reduce((n,ch)=>n+letters[ch].split('/')[0].length+1,0)
  const layer=pixelLayer(w,11)
  layer.type(s,0,0,1,color,letters)
  return `<g transform="translate(${x} ${y}) scale(${scale})">${layer.svg()}</g>`
}
const text=(x,y,s,size,fill='e8d9ed',bold=400)=>`<text x="${x}" y="${y}" fill="#${fill}" font-size="${size}" font-weight="${bold}" font-family="Arial,Helvetica,sans-serif">${s}</text>`
const group=(pos,s)=>`<g transform="${pos}">${s}</g>`
const animate=(cls,s)=>`<g class="${cls}">${s}</g>`
function wrap(w,h,label,content,motion='',styles='') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${3*w}" height="${3*h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="name">
<title id="name">${label}</title>
<style>${styles}
@media (prefers-reduced-motion:no-preference) {
${motion}
}
</style>
${content}
</svg>`
}

function gradient(p,colours,h=76,w=240){
  const b=h/colours.length
  colours.forEach((c,k)=>{
    p.box(0,round(b*k),w,Math.ceil(b+1),c)
    for(let i=0;i<w;i+=2) if(random()<.36&&k>0) p.dot(i,round(b*k)-1,c)
  })
}
function clouds(p,list,shadow,light) {
  for(const [x,y,w] of list){
    for(let i=0;i<w;i++){
      const f=i/w, h=round((3+2*cos(f*19)+sin(f*51)+random())*sin(f*PI))
      p.box(x+i,y-h,1,h,shadow)
      if(i%3||random()<.4) p.dot(x+i,y,light)
    }
    for(let i=0;i<w/9;i++)p.box(x+int(0,w),y+int(1,3),int(2,11),1,light)
  }
}
function towers(p,x1,x2,y,low,high,colors,windows,step=3) {
  for(let x=x1;x<x2;){
    const w=int(6,13),h=int(low,high),fill=pick(colors)
    p.box(x,y-h,w,h,fill)
    if(random()<.45)p.box(x+1,y-h-2,w-4,2,fill)
    if(random()<.28)p.box(x+2,y-h-6,1,6,fill)
    for(let j=y-h+2;j<y-1;j+=step)
      for(let k=x+1;k<x+w-1;k+=3)if(random()<.48)p.box(k,j,2,1,pick(windows))
    x+=w+int(0,2)
  }
}

function sentinels() {
  const p=pixelLayer(240,76)
  const {dot,box,line,oval}=p
  gradient(p,['503774','704383','904e89','ac568e','ce618d','eb7588','fd9588','ffad7a','ffc174','ffdb8b','ffb577'])
  clouds(p,[[-9,28,59],[83,19,72],[171,37,54]],'c76089','ff9b99')
  oval(162,43,16,16,'ffbf7b')
  oval(162,43,14,14,'fff2b0')
  box(140,42,17,1,'ffc882')
  box(159,51,23,1,'ffcb86')
  towers(p,0,34,55,2,10,['bb5d79'],['ff9c76'])
  towers(p,191,241,55,4,14,['a25274','b55a7d'],['ffd880','fc9880'])
  for(let i=55;i<76;i++){
    box(0,i,240,1,['ae5988','83467a','613b71','392956','2b2049'][Math.floor((i-55)/5)])
    for(let j=0;j<16;j++)box(int(0,240),i,int(1,10),1,pick(['ba5380','e37281','583167']))
    for(let j=0;j<7;j++)box(162+int(-24,22),i,int(1,10),1,pick(['ff956f','ffb56f','ffe28f']))
  }
  for(let x=0;x<150;x++){
    const h=round(6+6*cos(x/13)+11*sin(x/36)+random()*4)
    box(x,76-h,1,h,'392048')
    box(x,80-h,1,h,'211733')
    if(random()<.6) dot(x,76-h,'7c3557')
  }
  box(59,45,34,12,'5b2946')
  for(let i=0;i<6;i++)box(60+i,45-i,32-i*2,1,'341a3e')
  box(60,45,32,1,'e9756c')
  for(const x of [63,68,75,80])box(x,48,3,5,'ffcd71')
  // Red and ivory stripes on the stone tower.
  for(let i=0;i<32;i++){
    const d=5+Math.floor(i/8), red=Math.floor(i/8)%2
    box(92-d,22+i,2*d,1,red?'762342':'a45b78')
    box(92,22+i,d,1,red?'cf4248':'ffd09a')
    box(92+d-2,22+i,2,1,red?'ff6550':'fff2a6')
  }
  for(let y=26;y<49;y+=9)box(90,y,2,4,'402042')
  box(84,19,16,3,dark)
  box(86,11,12,8,dark)
  box(88,12,8,6,'ffae52')
  box(90,12,5,6,'fffcb6')
  box(84,10,16,2,night)
  for(let j=0;j<6;j++)box(85+j,10-j,14-j*2,1,dark)
  box(92,2,1,4,night)
  dot(92,1,'fff0a1')
  for(const x of [82,85,99,102])box(x,16,1,5,dark)
  box(82,16,21,1,'853855')
  box(82,20,21,2,dark)
  // A little fishing boat beyond the rocks.
  box(182,55,15,2,'52284a')
  box(184,57,11,1,dark)
  box(190,43,1,12,dark)
  for(let i=0;i<9;i++)box(190-i,45+i,i,1,'ffdfac')
  for(const [x,y] of [[141,17],[135,12],[155,20],[153,9]]){
    line(x-3,y-1,x,y+1,dark); line(x,y+1,x+3,y-1,dark)
  }
  const beam='<path fill="#fff8bc" opacity=".27" d="M94 13L245 -5V39L94 16Z"/><circle cx="93" cy="15" r="6" fill="#ffeb76" opacity=".3"/>'
  return [p.svg()+animate('beam',beam),'.beam{transform-origin:93px 15px;animation:sweep 6s ease-in-out infinite}@keyframes sweep{0%,100%{transform:scaleX(1);opacity:1}49%,52%{transform:scaleX(-1);opacity:.65}24%,75%{opacity:0}}']
}

function setu() {
  const p=pixelLayer(240,76)
  const {box,oval,line,dot}=p
  gradient(p,['78518b','995c9b','c573a4','e9849f','f99890','ffb279','ffcb81','ffdd99','ffc581'])
  clouds(p,[[-5,19,60],[48,28,49],[159,24,44],[198,15,64]],'d67298','ffada1')
  towers(p,0,241,59,12,24,['9c4e72','975076'],['ffb375'])
  // Arches and turrets inspired by the old station at Fort.
  function arch(x,y,w,h,col,glow) {
    box(x,y+3,w,h-3,col)
    box(x+1,y+1,w-2,2,col)
    box(x+2,y,w-4,1,col)
    box(x+1,y+4,w-2,h-5,glow)
    box(x+2,y+2,w-4,2,glow)
    box(x+Math.floor(w/2),y+3,1,h-3,col)
  }
  const wall='a45158',dim='6d324a',sand='f08f63',rim='ffbc74'
  box(15,36,210,29,dim)
  for(let i=0;i<8;i++)box(17+i,35-i,206-2*i,1,'673951')
  for(let x=20;x<220;x+=8) {
    box(x,36,7,27,wall)
    box(x,35,1,29,sand)
    arch(x+1,38,5,10,dark,pick([rim,'d06f50','ffd37d']))
    arch(x,50,7,15,night,pick(['fc9654','763643','ffae59']))
  }
  for(const y of [35,48,62]) {
    box(15,y,210,1,rim)
    box(15,y+1,210,1,dim)
  }
  for(const x of [30,67,92,148,173,210]) {
    const y=(x===67||x===173)?29:25
    box(x-5,y,11,64-y,dim)
    box(x-5,y,7,63-y,'cc6957')
    for(let j=0;j<13;j++)box(x-Math.floor((13-j)/2),y-j,Math.floor((13-j)/2)*2+1,1,night)
    line(x,y-16,x,y-8,night)
    box(x-6,y,13,1,rim)
    box(x-5,y+2,11,1,sand)
    arch(x-3,y+4,7,12,dark,'ffb65e')
    box(x-5,44,11,1,rim)
    arch(x-3,48,7,15,dark,'e6924d')
  }
  // Dome, lantern and clock.
  box(102,28,36,37,dim)
  box(105,25,25,38,wall)
  oval(120,29,15,14,dim)
  oval(117,28,12,13,'bf5a4a')
  for(let i=-2;i<=2;i++)line(120+2*i,16,120+6*i,28,sand)
  box(116,11,9,6,dim)
  box(118,12,4,4,rim)
  for(let j=0;j<6;j++)box(115+j,11-j,11-j*2,1,dark)
  box(120,3,1,6,dark)
  for(let x=106;x<=133;x+=6)arch(x,30,5,9,night,'ffd284')
  box(101,28,38,2,sand)
  box(103,40,33,1,rim)
  box(98,43,44,22,wall)
  for(let j=0;j<21;j++)box(98+j,46-Math.floor(j/1.4),45-j*2,1,dim)
  line(98,46,120,30,rim);line(120,30,142,46,sand)
  oval(120,42,6,6,night);oval(120,42,5,5,rim)
  line(120,42,118,39,dim);line(120,42,123,41,dim)
  arch(112,49,17,17,night,'5f2d4a')
  arch(101,51,8,13,dark,'ffb05b')
  arch(132,51,8,13,dark,'fba951')
  for (const x of [99,110,129,140])box(x,47,2,18,sand)
  box(0,64,240,12,'271936')
  for(let x=0;x<240;x+=3)box(x,int(65,74),int(2,10),1,pick(['914459','4e2a4c','50203b']))
  for(const x of [13,53,83,158,187,223]){
    box(x,47,1,20,night)
    box(x-3,49,7,1,night)
    for(const i of [-3,3])oval(x+i,48,1,2,'fff09c')
  }
  const car=pixelLayer(24,11)
  car.box(5,0,12,2,'f4a245');car.box(4,2,14,3,'ffc354')
  car.box(6,2,4,3,'604158');car.box(11,2,5,3,'473354')
  car.box(0,5,23,4,night);car.box(0,5,3,2,'fff9b5');car.box(21,5,2,2,'ff5454')
  for(const x of [4,17]){car.oval(x,8,2,2,'0e0c24');car.dot(x,8,'b8888c')}
  return [p.svg()+animate('taxi',car.svg(85,62)),'.taxi{animation:taxi 13s linear infinite -6s}@keyframes taxi{0%{transform:translateX(166px)}75%,100%{transform:translateX(-120px)}}']
}

function tile(name,label,summary,short,draw) {
  const [scene,css,styles]=draw()
  for(const small of [false,true]){
    const w=small?136:240,h=small?109:114,cut=small?72:76
    const margin=small?8:11
    const colour='fff1d0'
    const arrow=group(`translate(${w-margin-7} ${cut+8})`,'<path fill="#ffbb83" d="M1 0h7v7H6V3L1 8L0 7L5 2H1Z"/>')
    const caption=bitmap(label,margin,cut+7,small?1:1.18,colour)+arrow+
      text(margin,h-7,small?short:summary,small?10.8:9.15,'e1cfe7')
    const art=group(`translate(${(w-240)/2} 0)`,scene)
    save(name+(small?'-small':''),wrap(w,h,label+' · '+summary,art+
      `<path fill="#18152e" d="M0 ${cut}H${w}V${h}H0Z"/>${caption}`,css,styles))
  }
}

tile('sentinels','Sentinels','Five network decoys on one Python event loop','Network decoys',sentinels)
tile('setu','SanchaarSetu','Keeping government registries in sync','Registry sync',setu)


// The transfer path returns to the same account.
function graph() {
  const p=pixelLayer(240,76),{line,box,oval,dot}=p
  gradient(p,['201d47','312258','402762','582e75','75377e','964688','cc5992','e97795','e89887','d26b8c'])
  for(let i=0;i<68;i++)dot(int(0,239),int(0,28),pick(['aa7cc1','d9aee6','a769ae']))
  clouds(p,[[1,23,42],[132,17,66],[67,34,65]],'743581','af5b97')
  towers(p,0,240,60,10,22,['834179','934583'],['eb849f','ffa388'])
  towers(p,0,240,60,13,29,['462b68','51275e'],['ce6fa1','f19587','82468d'])
  towers(p,0,240,62,10,21,['252049','312052'],['f99479','b6608a','98648e'])
  box(0,61,240,15,'211943')
  for(let i=0;i<200;i++)box(int(0,239),int(62,75),int(2,9),1,pick(['4b2e66','593072','442252']))
  const path=[[68,38],[109,15],[170,23],[132,43],[68,38]]
  for (const [x,y] of [[12,26],[38,19],[215,18],[196,42], ...path.slice(0,-1)]) {
    const w=int(5,9)
    box(x-w,y+5,w*2,56-y,'151634')
    box(x-w,y+5,w,54-y,'26204b')
    box(x-w,y+4,w*2,1,'ef6991')
    box(x-w+2,y+2,w*2-4,2,'161536')
    for(let row=y+7;row<58;row+=3){
      for(let j=x-w+1;j<x+w-1;j+=3)box(j,row,2,1,pick(['60529b','fca299','fd798c','c65f8b','241d49']))
    }
    for(let i=0;i<10;i++)box(x+int(-w,w),int(61,72),int(1,4),1,pick(['994782','f07796','ffb591']))
  }
  for(const [a,b] of [[[0,33],[38,19]],[[38,19],[68,38]],[[38,19],[109,15]],[[170,23],[215,18]],[[132,43],[196,42]],[[170,23],[196,42]],[[196,42],[239,18]]])
    line(...a,...b,'c76fba')
  for(let j=1;j<path.length;j++){
    const [x,y]=path[j-1],[x1,y1]=path[j]
    line(x,y+1,x1,y1+1,'b04685')
    line(x,y,x1,y1,'ffbf7b')
  }
  for(const [x,y] of [[38,19],[215,18],[196,42],...path.slice(0,-1)]){
    oval(x,y,4,4,'ff718a')
    oval(x,y,3,3,night)
    oval(x,y,1,1,'fff7b0')
  }
  const moving = '<circle cx="0" cy="0" r="4" opacity=".45" fill="#ffec7a"/><rect x="-1.5" y="-1.5" width="3" height="3" fill="#fffbd7"/>'
  const css=path.map(([x,y],i)=>`${i*25}%{transform:translate(${x}px,${y}px)}`).join('')
  return [p.svg()+animate("transfer",moving),`.transfer{animation:cycle 6s linear infinite}@keyframes cycle{${css}}`,'.transfer{transform:translate(68px,38px)}']
}

function recall() {
  const p=pixelLayer(240,76),{box,line,oval,dot}=p
  gradient(p,['191935','252349','2b356c','3b477f','615588','886790','ac658d','e09090','ffb794'])
  for(let i=0;i<45;i++)dot(int(1,239),int(12,43),pick(['ffedab','bf99c3']))
  towers(p,0,240,65,10,24,['46355a','493d6f'],['fc9977','c16e8a'])
  towers(p,0,240,67,5,16,['302750','191938'],['d48c78','eeba94'])
  // Station roof, ironwork and fluorescent lamps.
  box(0,0,240,9,'15122c')
  for(let x=-12;x<240;x+=24) {
    line(x,6,x+12,16,night); line(x+12,16,x+24,6,night)
    line(x+1,6,x+12,15,night); line(x+12,15,x+23,6,night)
  }
  box(0,15,240,3,'21122f')
  box(0,18,240,1,'9d647a')
  for(const x of [20,79,162,215]){
    box(x,18,5,55,night)
    box(x+3,19,1,51,'684261')
    for(const dx of [-1,1])for(let j=0;j<3;j++)line(x+2,30+j,x+2+dx*12,18,night)
  }
  for(const x of [48,104,190]){
    box(x-6,18,2,5,night);box(x+6,18,2,5,night)
    box(x-10,22,22,1,'443858');box(x-9,23,20,2,'fff3b9')
    box(x-7,25,16,1,'efa575')
  }
  for(let x=0;x<240;x+=14){
    box(x,60,1,9,dark)
    box(x,60,14,1,dark)
    box(x,63,14,1,dark)
  }
  box(0,69,240,7,night);box(0,69,240,1,'af7286')
  for(let x=0;x<240;x+=10)box(x,71,6,1,'d58884')
  // Clock suspended from the roof. The hour and minute hands read 10:08.
  const x=130,y=40
  box(x-2,6,5,21,night)
  box(x-5,15,11,5,'33223e')
  for(const [r,c] of [[22,'15142c'],[20,'ab5d65'],[19,'432744'],[17,'ffbd79'],[15,'ffe2a1']])oval(x,y,r,r,c)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    line(x+cos(a)*13,y+sin(a)*13,x+cos(a)*15,y+sin(a)*15,'4b253f')
  }
  line(x,y,x-7,y-5,night);line(x,y-1,x-7,y-6,night)
  line(x,y,x+10,y-9,night);line(x+1,y,x+11,y-9,night)
  oval(x,y,2,2,'4a253d')
  const hand=group('translate(130 40)',animate('seconds','<path d="M-2 -1h15v1h-15Z" fill="#cb4634"/>'))
  const p2=pixelLayer(240,76)
  for (const u of [46,98,190]) {
    p2.box(u-15,60,30,6,'523052');p2.box(u-15,62,30,1,'db7f63')
    p2.box(u-16,65,32,2,'291737')
    p2.box(u-13,66,2,5,night);p2.box(u+12,66,2,5,night)
  }
  // A small departure board.
  p2.box(64,25,1,9,night)
  p2.box(95,25,1,9,night)
  p2.box(59,33,42,16,night);p2.box(60,34,40,14,'5f3955');p2.box(61,35,38,12,'18112a')
  p2.type('10:08',67,38,1,'ffb065',{
    1:'.#./##./.#./.#./.#./.#./###',
    0:'.###./#...#/#...#/#...#/#...#/#...#/.###.',
    8:'.###./#...#/#...#/.###./#...#/#...#/.###.',
    ':':'././#./././#./.'
  })
  return [p.svg()+hand+p2.svg(),'.seconds{animation:tick 60s steps(60,end) infinite}@keyframes tick{to{transform:rotate(360deg)}}']
}

function netra(){
  const p=pixelLayer(240,76),{box,dot,line,oval}=p
  // A backlit inspection table with stacked sample notes.
  gradient(p,['16263a','1f4055','266473','287582','347f87','2f6d80','234964','172642'])
  for(let x=2;x<240;x+=10)box(x,0,1,76,'315970')
  for(let y=2;y<76;y+=10)box(0,y,240,1,'315970')
  for (const [x,y] of [[-33,2],[156,47],[44,18],[48,14],[52,10]]){
    box(x-2,y+2,114,55,'13283b')
    box(x,y,112,54,'85d5b7');box(x+2,y+2,108,50,'2d8780')
    box(x+3,y+3,106,48,'54b49e')
    for(let i=0;i<108;i+=3) {
      const v=round(2*sin(i*.21))
      box(x+3+i,y+6+v,2,1,'97d8a6')
      box(x+3+i,y+46-v,2,1,'97d8a6')
    }
    for(let a=0;a<12;a++)oval(x+28,y+27,18-a,18-a,a%2?'2c8a7f':'58b499')
    oval(x+28,y+27,13,13,'54b196')
    for(let i=0;i<6;i++)box(x+53,y+14+i*4,int(22,49),2,pick(['2e807a','82c99a']))
    for(const xx of [9,95])for(const yy of [7,41])box(x+xx,y+yy,7,5,'35877c')
    box(x+47,y+2,2,50,'a8e5ac')
    box(x+50,y+2,1,50,'23656b')
  }
  const cx=122,cy=32
  for(const [d,c] of [[9,'0d2237'],[6,'253651'],[3,'6a657c']]){
    for(let t=0;t<37;t++)oval(141+t,46+round(t*.8),d,d,c)
  }
  for (const [r,c] of [[29,'122138'],[27,'626b86'],[26,'ffc575'],[24,'1c3346'],[22,'47c6b1'],[20,'85e1b3']])oval(cx,cy,r,r,c)
  for(let i=-11;i<=11;i+=2)line(cx-11,cy+i,cx+11,cy+i,'79d5ac')
  for(const y of [21,26])box(114,y,17,3,'154657')
  box(123,23,4,9,'154657');box(120,31,5,3,'154657');box(114,32,8,3,'154657')
  for(let j=0;j<10;j++)box(115+j,34+j,5,1,'154657')
  line(106,25,114,16,'deffcd');line(108,27,116,18,'e3ffd9')
  for(const [x,y,dx,dy] of [[68,16,1,1],[177,16,-1,1],[68,58,1,-1],[177,58,-1,-1]]){
    for(let j=0;j<2;j++){
      line(x,y+dy*j,x+dx*6,y+dy*j,cream)
      line(x+dx*j,y,x+dx*j,y+dy*6,cream)
    }
  }
  return [p.svg()+animate('scan','<path fill="#89ffd6" opacity=".3" d="M70 20H176v4H70Z"/><path fill="#d4ffe4" d="M70 24H176v1H70Z"/>'),
    '.scan{animation:scan 5s ease-in-out infinite}@keyframes scan{0%,100%{transform:translateY(-3px);opacity:0}14%,75%{opacity:1}85%{transform:translateY(30px);opacity:0}}']
}

function rfp() {
  const p=pixelLayer(240,76),{box,line,dot,oval}=p
  gradient(p,['2e1e43','412249','5b2847','793954','9d4f54','ca715e','bd685f','874250'])
  for(let x=0;x<240;x+=10)box(x,0,1,76,'51284b')
  for(let i=0;i<260;i++)box(int(0,239),int(0,75),int(1,5),1,pick(['713951','8e4d64','3a213f']))
  function tin(x,y,color,paint,lid){
    oval(x+4,y+21,19,6,'4d2740')
    oval(x,y+19,14,6,night)
    box(x-14,y,29,20,night)
    box(x-13,y,27,19,'cdc1b7');box(x-13,y,5,19,'897592')
    oval(x,y+18,13,5,'afa4ad')
    oval(x,y+15,13,5,color)
    box(x-13,y+4,27,11,color)
    box(x-10,y+3,4,13,paint)
    box(x+10,y+3,3,13,'654062')
    oval(x,y,14,6,night);oval(x,y,13,5,lid);oval(x,y,11,4,paint)
    box(x-9,y-1,10,1,cream)
    box(x+4,y+4,3,9,paint);box(x+6,y+4,2,6,paint)
    oval(x+5,y+12,1,1,paint)
  }
  tin(23,3,'8762b3','c895fa','dcdbef')
  tin(70,5,'b42352','ff5f68','f3c7a7')
  tin(49,34,'bb6634','ffba42','ffed94')
  tin(181,8,'276b79','41c3aa','b4e5d6')
  tin(204,36,'b73856','ff675e','e8c197')
  // Clipped supplier quote and paint chips.
  box(84,9,70,66,night);box(86,6,66,66,'d0764c');box(88,8,62,62,'703751')
  box(91,10,56,57,'ffefc0')
  box(92,62,54,4,'f8d099')
  box(109,6,19,8,'785f75')
  box(113,3,11,5,'d6af99')
  box(111,9,15,2,'e9ddbd')
  box(98,18,33,3,'a35555')
  for(let i=0;i<3;i++)box(98,24+i*3,int(22,42),1,'df9c7c')
  for(let j=0;j<3;j++){
    box(98,35+j*6,5,4,'e2a078')
    box(106,36+j*6,int(14,21),2,'ad7777')
    box(133,36+j*6,7,2,'bc7765')
  }
  box(98,54,42,1,'d28b66');box(123,57,17,3,'804057')
  for (const [i,c] of ['d23750','f47d36','fdc245','46cdb3','4771c9'].entries()){
    const x=154+i*4,y=37+i*5
    for(let j=0;j<11;j++){
      box(x-j,y+j,21,1,night)
      box(x-j+1,y+j,19,1,'fff0c0')
      if(j>0&&j<10)box(x-j+2,y+j,14,1,c)
    }
  }
  for(let j=0;j<30;j++)box(78-round(j*.3),29+j,4,1,'f8bb4a')
  for(let j=0;j<8;j++)box(80-round(j*.3),22+j,4,1,'bb7962')
  for(let j=0;j<8;j++)box(80-round(j*.4),15+j,7,1,j<4?'ff6364':'f2c8a1')
  for(let i=0;i<4;i++)box(int(60,82),int(60,70),int(2,3),int(1,2),'e8565b')
  const marks=[0,1,2].map(i=>group(`translate(98 ${36+i*6})`,animate('mark m'+i,'<path fill="#1e685c" d="M0 0h1v1h1V0h1v-1h1v-1h2v2H5v1H4v1H3v1H1V2H0Z"/>'))).join('')
  return [p.svg()+marks,'.mark{animation:check 6s steps(1) infinite}.m1{animation-delay:.5s}.m2{animation-delay:1s}@keyframes check{0%,79%{opacity:1}80%,100%{opacity:0}}']
}

tile('graph','GraphSentinel','Tracing suspicious transfers across accounts','Fraud detection',graph)
tile('recall','OpsRecall','Replaying outages when logs arrive late','Incident history',recall)
tile('netra','Project Netra','Screening synthetic banknotes with OpenCV','Banknote screening',netra)
tile('rfp','RFP Automation','Turning paint specifications into quotes','Tender pricing',rfp)


// After dark, looking out over the harbour from the desk.
function room(){
  state=2727
  const p=pixelLayer(204,160), {dot,box,oval,line}=p
  const edge='140f2c',wood='914056',sun='fc9d69',pink='ee7b86',shade='4c2347'
  gradient(p,['171642','222255','322863','463472','6a407f','90538c','c3608f','fe877f'],90,204)
  for(let i=0;i<100;i++)dot(int(1,190),int(0,50),pick(['ffe8af','8353a3','b682af']))
  oval(144,26,10,10,'fff0bb')
  oval(148,22,9,9,'312765')
  clouds(p,[[105,42,43],[28,29,38],[151,46,40]],'634080','a45998')
  towers(p,0,204,85,16,36,['462964','603775'],['f8a583','ac6498'])
  towers(p,0,204,87,12,34,['211d4d','301f56'],['f6678a','f9ab81','9e649d','634897'])
  box(0,85,204,14,'2e2355')
  for(let i=0;i<160;i++)box(int(0,203),int(86,98),int(1,5),1,pick(['f58c83','9e528c','64367a','462857']))
  for(const x of [4,57,121,179]){
    box(x,0,6,100,edge)
    box(x,1,1,96,'833961')
    box(x+5,0,1,96,'52316c')
  }
  box(0,0,204,6,edge)
  for(let i=0;i<2;i++){
    box(0,6+i*6,204,4,'301b45')
    box(0,9+i*6,204,1,'8e3e66')
  }
  box(0,98,204,17,shade)
  box(0,98,204,2,'ee7d82')
  box(0,101,204,3,edge)
  // Gathered curtain and shadow at the edge of the window.
  for(let i=0;i<106;i++) {
    const r=round(21-13*sin(i/132*PI))
    box(0,i,r+7,1,edge)
    box(0,i,r+5,1,'6b2958')
    box(0,i,r,1,'a74967')
    box(0,i,r-3,1,'51214a')
    box(0,i,r-6,1,'7b2e5b')
    box(0,i,r-9,1,'341c43')
  }
  box(179,0,25,114,edge)
  for(let j=0;j<5;j++)box(179+j*5,0,5,115,['58305a','38204d','2a1d43','211938','18152e'][j])
  // A string of warm lights.
  for(let i=0;i<182;i++){
    const y=round(7+14*sin(i/180*PI))
    dot(i,y,edge)
    if(i%15===8){
      box(i-1,y,3,4,edge)
      oval(i,y+4,2,2,'ff9975')
      box(i-1,y+3,3,3,'fff3b2')
    }
  }
  // Desk, planks and edge.
  box(0,112,204,48,edge)
  box(0,113,204,30,wood)
  box(0,114,204,11,'b75559')
  box(0,114,204,1,sun)
  box(0,126,204,17,'e07060')
  for(let y of [123,136])box(0,y,204,1,'82364e')
  for(let j=0;j<100;j++)box(int(0,203),int(114,142),int(1,14),1,pick(['ffc076','cc605c','ac4958']))
  box(0,142,204,2,'ffae70')
  box(0,144,204,6,'9d4055')
  box(0,149,204,1,shade)
  box(0,154,204,6,'512045')
  for(const x of [10,162])box(x,150,6,10,edge)
  // Plant on a short stack of books.
  function book(x,y,w,c){
    box(x,y,w,8,edge);box(x+1,y+1,w-2,6,c)
    box(x+5,y+2,w-6,4,'fbca91');box(x+7,y+3,w-9,1,'d98574')
  }
  book(-1,113,43,'7b4c94')
  book(2,106,35,'429293')
  const leaf=(x,y,l,h)=>{
    for(let j=0;j<=h;j++){
      const w=round(5*sin(j/h*PI))
      const X=round(x-l*(1-j/h)**1.2)
      box(X-w-1,y+j,w*2+2,1,edge)
      box(X-w,y+j,w,1,'216268')
      box(X,y+j,w+1,1,'388781')
      dot(X,y+j,'8bd6a5')
    }
  }
  for(const [x,y,l] of [[19,43,8],[18,53,20],[20,59,-24],[22,48,-10],[19,63,11],[20,65,-11],[17,71,17],[22,72,-20]])leaf(x,y,l,85-y)
  box(6,83,30,7,edge);box(8,84,26,4,'ff986a')
  for(let j=0;j<17;j++){
    const k=Math.floor(j/6)
    box(8+k,89+j,26-2*k,1,edge)
    box(10+k,89+j,22-2*k,1,j<3?'963b54':'e56250')
    box(12+k,92+j*.7,3,1,'ffac67')
  }
  // Off-white CRT, glass, terminal and recessed disk drive.
  oval(93,120,49,5,shade)
  function bezel(x,y,w,h,c){
    box(x+2,y,w-4,h,c);box(x,y+2,w,h-4,c)
    box(x+1,y+1,w-2,h-2,c)
  }
  bezel(44,43,92,66,edge)
  bezel(46,45,88,62,'a4626c')
  bezel(46,45,83,62,'ffe1ac')
  box(48,46,77,1,'ffffdc')
  for(let x=130;x<134;x+=2)box(x,54,1,14,'6a3557')
  box(47,102,81,4,'e09277')
  bezel(50,49,75,50,'ba6b71')
  bezel(52,51,71,46,edge)
  bezel(54,53,67,42,'21204a')
  box(55,54,65,5,'46376b')
  for(let i=0;i<3;i++)box(57+4*i,55,2,2,['ff727e',gold,'7be6c1'][i])
  for(const [i,row] of [
    [[0,10,0],[12,9,1],[23,12,2]],
    [[0,8,0],[10,13,1],[25,8,2],[35,11,3]],
    [[4,12,3],[18,7,0],[27,19,2]],
    [[4,7,0],[13,11,3],[26,6,1]],
    [[8,9,0],[19,19,2]],
  ].entries()) for(const [x,w,k] of row) box(59+x,63+i*4,w,2,['fb81a1','91e6cc','ffbe79','b496ff'][k])
  line(59,86,62,88,'8ffad7');line(62,88,59,90,'8ffad7')
  box(114,101,6,2,edge);box(115,101,3,1,'76fdce')
  bezel(42,107,95,15,edge)
  bezel(44,109,91,11,'ae656d');bezel(44,109,84,11,'f4bb93')
  box(46,109,80,1,'fff4c2')
  box(48,112,5,5,'633556');box(49,113,3,3,'fe8666')
  for(let x=58;x<=78;x+=3)box(x,113,2,4,'8d4b58')
  box(94,113,29,2,edge);box(114,116,7,1,'a65f63')
  // Keyboard and curled mouse wire.
  for(let i=0;i<=14;i++){
    const k=round(i/3)
    box(48-k,124+i,80+2*k,1,edge)
    if(i>0&&i<13)box(50-k,124+i,76+2*k,1,i>10?'ca7a72':'ffdc9e')
  }
  for(let row=0;row<3;row++)for(let col=0;col<14;col++) {
    if(row==2&&col>3&&col<10)continue
    box(53+5*col-row,126+row*3,row===2&&col===3?34:4,2,col===13?'ee6860':'7a4660')
  }
  for(let x=0;x<19;x++)dot(130+x,119+round(x*.37+2*sin(x/2)),edge)
  oval(149,130,8,6,edge);oval(149,129,6,5,'ffd997')
  box(149,124,1,5,'8c5466')
  // Glazed cup with coffee.
  oval(177,129,16,3,shade)
  oval(188,119,7,7,edge);oval(188,119,5,5,'ffdfad');oval(188,119,3,3,'ad485e')
  bezel(165,109,21,21,edge);bezel(167,110,17,18,'ed7371')
  box(180,113,4,14,'b74c60');box(169,114,2,10,'ffb582')
  oval(175,110,10,3,'fff1c5');oval(175,110,8,2,'642945')
  const vapour=pixelLayer(10,16)
  for(let j=0;j<13;j++)vapour.box(4+sin(j*.6)*2,j,2,1,'fff0cd')
  const steam=animate('steam',vapour.svg(168,92))+animate('steam next',vapour.svg(175,89))
  return p.svg()+steam+animate('cursor','<rect x="65" y="90" width="6" height="1" fill="#8ffad7"/>')
}


function toolIcon(i,accent) {
  const p=pixelLayer(17,17),{box,dot,line,oval}=p
  if(i===0){
    for(let j=0;j<2;j++)for(const dy of [-1,1]){
      line(j,8,4+j,8+4*dy,accent)
      line(16-j,8,12-j,8+4*dy,accent)
    }
    line(9,2,6,14,cream);line(10,2,7,14,cream)
  }else if(i===1){
    for(const y of [1,9]){
      box(1,y,15,7,accent);box(2,y+1,13,4,'563a65')
      box(3,y+2,2,2,cream);box(9,y+2,5,1,accent)
    }
  }else if(i===2){
    for(let j=0;j<3;j++){
      const y=3+j*4
      box(1,y,15,3,accent);oval(8,y+2,7,3,accent)
      oval(8,y,7,3,'3d3658');oval(8,y-1,7,2,accent)
      dot(5,y+3,cream)
    }
  }else{
    for(const a of [2,8,14])for(const b of [4,12]){
      line(2,a,8,b,'9178c6');line(8,b,14,8,'9178c6')
      oval(2,a,2,2,accent)
    }
    for(const y of [4,12])oval(8,y,2,2,cream)
    oval(14,8,2,2,accent)
  }
  return p.svg()
}

const stack=[
  ['Languages','ffbe80',['Python','Java','TypeScript'],['JavaScript','SQL','C']],
  ['Backend','f58fae',['FastAPI','Node.js','Kafka'],['Redis','Temporal','Docker']],
  ['Databases','87ded0',['PostgreSQL','pgvector'],['Neo4j','MySQL']],
  ['Data and ML','c6afff',['NumPy','SciPy','pandas'],['PyTorch','scikit-learn','OpenCV']]
]
const desk=room()
for(const small of [false,true]){
  const width=small?204:512, height=small?384:160
  const label=stack.map(([name,,a,b])=>name+' — '+[...a,...b].join(', ')).join('. ')
  const motion=`.cursor{animation:blink 1.3s steps(1) infinite}
  .steam{animation:rise 3.8s steps(10) infinite}
  .next{animation-delay:-1.7s}
  @keyframes blink{50%{opacity:0}}
  @keyframes rise{0%{transform:translateY(4px);opacity:0}25%{opacity:.65}100%{transform:translateY(-10px);opacity:0}}`
  let content=`<rect width="${width}" height="${height}" fill="#18152e"/>`+desk
  stack.forEach(([name,color,a,b],i)=>{
    const x=small?11:218, y=small?172+i*53:10+i*39
    const items=small?[a,b]:[[...a,...b]]
    content+=group(`translate(${x} ${y+1})`,toolIcon(i,color)) + bitmap(name,x+24,y,1,color)
    items.forEach((row,j)=>{
      content+=text(x+24,y+24+13*j,row.join(' · '),small?10.45:9.8,'f2e6f6')
    })
  })
  save(small?'stack-small':'stack',wrap(width,height,label,content,motion,'.steam{opacity:.5}'))
}


// Keep headings legible against both GitHub backgrounds.
for(const [slug,label] of [['projects','Projects'],['tools','Tech stack'],['side','On the side']]){
  const x=24, y=4
  const w=x+[...label].reduce((n,ch)=>n+letters[ch].split('/')[0].length+1,0)+1
  const p=pixelLayer(w,18), {dot,box,oval,line,type}=p
  const shadow='843e60'
  for(const [offset,color] of [[2,shadow],[0,night]]){
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)type(label,x+u,y+v+offset,1,color,letters)
  }
  type(label,x,y,1,cream,letters)
  if(slug==='projects'){
    box(1,2,7,6,night);box(0,3,9,13,night);box(1,4,16,13,night)
    box(1,3,6,5,gold);box(1,5,15,10,'eb7358')
    box(3,6,12,8,'fdf2cc');box(4,7,6,1,'d68b8e')
    for(let i=0;i<8;i++) {
      const j=1+Math.floor((7-i)/3)
      box(j-1,i+8,17,1,night);box(j,i+8,15,1,i===0?night:i===1?'fff8c3':i===7?'f28d57':gold)
    }
  }else if(slug==='tools'){
    box(2,1,14,16,night);box(1,2,16,14,night)
    box(2,2,14,14,'7067af');box(2,2,13,12,'9389e4')
    box(4,2,9,6,night);box(5,2,7,5,'c2c3e8');box(9,2,2,4,'494586')
    box(4,9,10,7,night);box(5,10,8,6,'fff0c8')
    box(5,10,8,2,'fb8188');box(6,13,6,1,'ad83a1');dot(3,14,cream)
  }else{
    oval(9,9,8,8,night);oval(9,9,7,7,'7aad61');oval(8,8,6,6,'c3e567')
    for(let i=0;i<10;i++){
      const k=Math.round(Math.sqrt(81-i*i))
      box(3+k,3+i,1,2,'fffddb');box(3+i,3+k,2,1,'fffddb')
    }
    for(const [u,v] of [[3,6],[4,6],[5,6],[6,5],[6,4],[6,3]])box(u,v,2,1,'fffddb')
  }
  save(slug,wrap(w,18,label,p.svg()))
}

