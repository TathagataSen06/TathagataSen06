// Rebuild the pixel controls with node scripts/pixel-profile.mjs (Node 22+).
// WebP panels are independent still illustrations. GitHub provides the disclosures and links.
import { mkdirSync, writeFileSync } from 'node:fs'
import { pixelLayer } from './pixels.mjs'
const root=new URL('../assets/pixel/',import.meta.url)
mkdirSync(root,{recursive:true})
const black='16121a', plum='30202d', plum2='512938', shade='852d37', red='eb3422', hot='ff6530', orange='ff9542', gold='ffc059', cream='fff0c6', paper='ffdf9d'
const save=(file,w,h,title,body)=>writeFileSync(new URL(file+'.svg',root),
 `<svg xmlns="http://www.w3.org/2000/svg" width="${3*w}" height="${3*h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="name"><title id="name">${title}</title>${body}</svg>\n`)
const round=Math.round
let state=6326
const rnd=()=> (state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
const int=(a,b)=>a+Math.floor(rnd()*(b-a+1))
const choose=a=>a[int(0,a.length-1)]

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

Object.assign(letters,{
 C:'.#####./##...##/##...##/##...../##...../##...../##...##/##...##/.#####.',
 E:'#######/##...../##...../##...../######./##...../##...../##...../#######',
 H:'##...##/##...##/##...##/##...##/#######/##...##/##...##/##...##/##...##',
 I:'######/..##../..##../..##../..##../..##../..##../..##../######',
 K:'##...##/##..##./##.##../####.../####.../##.##../##..##./##...##/##...##',
 U:'##...##/##...##/##...##/##...##/##...##/##...##/##...##/##...##/.#####.',
 V:'##...##/##...##/##...##/##...##/##...##/##...##/.##.##./.##.##./..###..',
 W:'##.....##/##.....##/##.....##/##.....##/##..#..##/##.###.##/##.###.##/.#######./..##.##..',
 x:'....../....../##..##/##..##/.####./..##../.####./##..##/##..##',
 w:'........./........./##.....##/##.....##/##..#..##/##.###.##/##.###.##/.#######./..##.##..',
 '0':'.#####./##...##/##..###/##..###/##.#.##/###..##/###..##/##...##/.#####.',
 '1':'..##./.###./####./..##./..##./..##./..##./..##./#####',
 '2':'.#####./##...##/.....##/....##./...##../..##.../.##..../##...../#######',
 '3':'.#####./##...##/.....##/.....##/..####./.....##/.....##/##...##/.#####.',
 '4':'...###./..####./.##.##./##..##./##..##./#######/....##./....##./....##.',
 '5':'#######/##...../##...../######./.....##/.....##/.....##/##...##/.#####.',
 '6':'.#####./##...##/##...../##...../######./##...##/##...##/##...##/.#####.',
 '7':'#######/.....##/....##./...##../..##.../.##..../.##..../.##..../.##....',
 '8':'.#####./##...##/##...##/##...##/.#####./##...##/##...##/##...##/.#####.',
 '9':'.#####./##...##/##...##/##...##/.######/.....##/.....##/##...##/.#####.',
 ',':'.../.../.../.../.../.../.../.##/.##/##.'
})
const widthOf=s=>[...s].reduce((z,k)=>z+letters[k].split('/')[0].length+1,0)-1
const title=(p,s,x,y,col=cream)=>p.type(s,x,y,1,col,letters)
const text=(x,y,value,size,col=cream,anchor='start',weight=400)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial,Helvetica,sans-serif" font-size="${size}" fill="#${col}" font-weight="${weight}">${value}</text>`
function arrow(p,x,y,color=gold){
 p.box(x,y,8,2,color);p.box(x+6,y,2,8,color)
 for(let i=0;i<8;i++)p.box(x+i-1,y+7-i,2,2,color)
}
function fold(p,x,y){
 p.box(x-8,y-7,17,14,black)
 p.box(x-7,y-7,15,13,shade)
 p.box(x-8,y-6,17,10,shade)
 p.box(x-7,y-6,15,10,red)
 p.box(x-6,y-7,13,1,hot)
 p.box(x-6,y+3,13,1,'cf281c')
 for(let i=0;i<5;i++){
   p.box(x-5+i,y-4+i,2,2,cream)
   p.box(x+4-i,y-4+i,2,2,cream)
 }
}
function glint(p,x,y){
 p.box(x-2,y,5,1,cream);p.box(x,y-2,1,5,cream)
}
function checker(p,x,y,w,h,col){
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if((i+j)%2===0)p.dot(x+i,y+j,col)
}
function nav(id,word,w,i){
 const p=pixelLayer(w,27),{box,line,oval}=p
 box(0,0,w,27,black)
 box(0,0,w,1,plum2);box(0,25,w,2,plum)
 box(0,25,w,1,red)
 for(let x=0;x<7;x++)box(i===1?w-x-4:2+x,25,1,1,hot)
 const x=round((w-widthOf(word)-20)/2)
 if(i===0){
    oval(x+7,12,7,7,orange);oval(x+7,12,6,6,black)
    for(let n=0;n<5;n++){
      box(x+7+n*.6,11-n,2+n%2,1,red)
      box(x+6-n*.6,12+n,2+n%2,1,cream)
    }
    oval(x+7,12,1,1,cream)
 }else if(i===1){
    box(x+1,6,14,13,gold);box(x+3,11,2,6,black)
    box(x+3,8,2,2,black);box(x+7,11,2,6,black)
    box(x+9,11,3,2,black);box(x+11,12,2,5,black)
 }else{
    box(x,7,15,11,paper);box(x,8,15,9,orange)
    for(let j=0;j<6;j++){box(x+j,7+j,15-2*j,2,black);box(x+j,7+j,15-2*j,1,cream)}
    box(x+6,12,3,3,red)
 }
 title(p,word,x+20,8)
 if(i<2){line(w-4,6,w-8,19,plum2);line(w-3,6,w-7,19,shade)}
 save(id,w,27,word,p.svg())
}
nav('portfolio','Portfolio',110,0)
nav('linkedin','LinkedIn',113,1)
nav('email','Email',110,2)

// A separate miniature landscape for each repository. Coordinates in art pixels.
function landscape(i){
 const p=pixelLayer(118,39),{dot,box,line,oval}=p
 const sky=(colors)=>{
  for(let j=0;j<39;j++){
    const k=Math.floor(j*colors.length/39)
    box(0,j,118,1,colors[k])
    if(j>0 && k!==Math.floor((j-1)*colors.length/39))for(let x=0;x<118;x+=2)if(rnd()<.8)dot(x,j,colors[k-1])
  }
  for(let a=0;a<22;a++)box(int(0,117),int(0,18),int(1,7),1,choose([red,shade,hot]))
 }
 const water=(y,x)=>{
  box(0,y,118,39-y,plum)
  for(let a=0;a<66;a++)box(int(0,117),int(y,38),int(1,7),1,choose([shade,red,plum2,black]))
  for(let a=0;a<24;a++)box(x+int(-11,11),int(y,38),int(1,5),1,choose([gold,hot,paper]))
 }
 const town=(y,shade1)=>{
   for(let x=0;x<115;){
     let w=int(4,8),h=int(4,16)
     box(x,y-h,w,h,shade1)
     if(rnd()<.4)box(x+1,y-h-3,1,3,shade1)
     for(let j=y-h+2;j<y-1;j+=3)for(let n=x+1;n<x+w-1;n+=2)if(rnd()<.5)dot(n,j,choose([gold,orange,hot]))
     x+=w+int(0,1)
   }
 }
 if(i===0){
   sky([plum2,shade,red,hot,orange,gold,paper,cream])
   oval(79,23,11,11,cream);box(67,24,24,1,gold);box(74,27,20,1,orange)
   water(30,79)
   for(let x=0;x<61;x++){
    const y=round(32-4*Math.sin(x/14)+int(-1,1));box(x,y,1,19,black)
   }
   for(let y=0;y<9;y++)box(41,9-y/2,48,y+1,y<3?paper:gold)
   box(23,22,17,9,plum);box(22,21,20,2,black)
   for(let x of [26,31,36])box(x,24,2,3,gold)
   for(let y=0;y<22;y++){
     let k=Math.floor(y/7)
     box(38-k,11+y,7+2*k,1,black)
     box(39-k,11+y,5+2*k,1,y%9<5?red:paper)
     box(39-k,11+y,3,1,y%9<5?shade:orange)
   }
   box(34,11,15,2,black);box(36,6,11,5,black);box(38,7,7,4,cream)
   for(let j=0;j<5;j++)box(41-j,j+2,1+j*2,1,black)
   box(41,0,1,5,black);glint(p,42,9)
 } else if(i===1){
   sky([shade,red,hot,orange,gold,paper,orange]);oval(53,20,14,14,cream);town(31,shade);water(31,53)
   for(let x=0;x<118;x++){
     const pos=x<25?(25-x)/25:x>80?(x-80)/38:(x-25)/55
     const y=x<25||x>80?10+round(15*pos):10+round(15*Math.sin(pos*Math.PI))
     box(x,y,1,2,black)
     if(x%4===1)box(x,y,1,26-y,plum)
   }
   box(0,26,118,4,black);box(0,26,118,1,red)
   for(const x of [25,80]){
     box(x-3,7,7,26,black);box(x-1,7,3,25,plum2)
     box(x+2,7,1,23,red);box(x-5,32,11,2,black)
     for(let y=0;y<5;y++)box(x-y,4+y,2*y+1,1,black)
     box(x-1,11,3,3,gold);box(x,1,1,5,black);box(x+1,1,5,2,red)
   }
   for(let x=8;x<100;x+=6)box(x,25,2,1,cream)
 } else if(i===2){
   sky([black,plum,plum2,shade,red,hot,orange])
   town(32,plum2);town(34,black);water(34,57)
   const nodes=[[13,14],[33,19],[53,6],[77,15],[65,26],[33,19],[14,27]]
   for(let n=1;n<nodes.length;n++){
     let [x,y]=nodes[n-1],[x1,y1]=nodes[n];line(x,y,x1,y1,hot)
   }
   for(let [x,y] of nodes){oval(x,y,3,3,red);oval(x,y,2,2,black);oval(x,y,1,1,cream)}
   glint(p,43,12)
 } else if(i===3){
   sky([plum,shade,hot,orange,gold,paper])
   town(33,plum);box(0,33,118,6,black);box(0,32,118,1,hot)
   box(0,0,118,4,black);for(let x=4;x<118;x+=29){box(x,3,3,31,black);line(x,14,x+12,3,black);line(x,14,x-12,3,black);box(x+10,4,10,2,cream)}
   oval(51,19,17,17,black);oval(51,19,15,15,red);oval(51,19,14,14,black);oval(51,19,13,13,paper)
   for(let k=0;k<12;k++)dot(51+11*Math.cos(k*Math.PI/6),19+11*Math.sin(k*Math.PI/6),black)
   line(51,19,45,15,black);line(51,19,58,13,black);line(51,19,53,28,red);oval(51,19,1,1,black)
 } else if(i===4){
   box(0,0,118,39,plum)
   for(let y=2;y<40;y+=6)box(0,y,118,1,plum2)
   for(let x=0;x<118;x+=6)box(x,0,1,39,plum2)
   for(const [x,y] of [[-12,-5],[54,22],[9,9]]){
    box(x,y,64,24,black);box(x+1,y+1,62,22,orange);box(x+3,y+3,58,18,shade);box(x+4,y+4,56,16,gold)
    for(let k=0;k<4;k++)box(x+8,y+7+k*3,16,1,shade)
   }
   for(let n=0;n<28;n++){box(n+56,n+21,11,3,black);box(n+58,n+22,6,2,shade)}
   oval(50,17,16,16,black);oval(50,17,15,15,orange);oval(50,17,13,13,black);oval(50,17,12,12,paper)
   for(const y of [11,14])box(44,y,13,2,black)
   line(50,11,53,15,black);line(53,15,50,19,black);box(45,18,6,2,black);line(46,20,51,24,black);line(47,20,52,24,black)
   glint(p,39,8);box(18,20,70,1,cream)
 } else {
   box(0,0,118,39,plum2)
   for(let x=0;x<116;x+=11)box(x,0,1,39,black)
   for(const [x,y,col] of [[12,12,hot],[23,27,gold],[77,6,red],[85,23,orange]]){
    oval(x,y+8,7,3,black);box(x-7,y,15,9,black);box(x-6,y,13,9,col);box(x-5,y,2,7,paper)
    oval(x,y,7,3,cream);oval(x,y,6,2,col);box(x+3,y,2,5,col)
   }
   box(32,2,33,36,black);box(33,3,31,34,orange);box(35,4,27,31,cream)
   box(43,0,11,7,shade);box(44,1,9,4,paper);box(38,9,19,2,red)
   for(let y=15;y<34;y+=7){line(38,y,40,y+2,black);line(40,y+2,44,y-2,black);box(47,y,11,2,shade)}
   for(let n=0;n<19;n++)box(76-n,13+n,3,4,black)
   box(74,12,4,4,gold)
 }
 return p
}


const projects=[
 ['sentinels','Sentinels','Five network decoys on a single event loop','Network decoys','Python · asyncio'],
 ['setu','SanchaarSetu','Syncing records across government registries','Registry sync','Kafka · Redis'],
 ['graph','GraphSentinel','Following payments back to the sender','Payment tracing','Neo4j · SQL'],
 ['recall','OpsRecall','Reconstructing outages when logs arrive late','Incident history','JavaScript'],
 ['netra','Project Netra','Screening synthetic banknote images','Banknote screening','OpenCV'],
 ['rfp','RFP Automation','Turning paint specifications into quotes','Tender pricing','React · PDF.js']
]
for(const [i,[slug,name,caption,short,tools]] of projects.entries()){
 const scene=landscape(i)
 for(const small of [true,false]){
  const w=small?222:452,h=39,p=pixelLayer(w,h),{box,line,dot}=p
  const edge=small?59:104
  for(let j=0;j<h;j++){
    const a=edge-Math.floor(j*(small?.24:.44))
    box(a,j,w-a,1,black)
    box(a-2,j,2,1,red)
    box(a-4,j,1,1,black)
    if(j%4===0)box(a-int(4,12),j,int(3,10),1,red)
    if(j%2===0)box(a+1,j,1,1,shade)
  }
  for(let j=0;j<39;j++){
    const a=w-27-Math.floor(j*.36)
    box(a,j,w-a,1,plum);dot(a,j,plum2)
    for(let k=0;k<5;k++)if((j+k)%2===0)dot(a+k,j,plum2)
  }
  box(0,0,w,1,plum2);box(0,h-2,w,2,black)
  box(edge,1,w-edge,1,plum)
  const x=edge+6
  title(p,name,x,8,cream)
  fold(p,w-16,19)
  const type=text(x,30,small?short:caption,small?10.1:9.5,paper)
  const toolsList=small?'':text(w-49,23,tools,9.2,gold,'end',600)
  save(slug+(small?'-small':''),w,h,name+' · '+caption+' · '+tools,scene.svg(small?-22:0)+p.svg()+type+toolsList)
 }
}


// Small still-life illustrations for the four links to code samples.
function item(i){
 const p=pixelLayer(52,52),{box,line,oval,dot}=p
 oval(25,25,23,23,gold)
 for(let y=3;y<47;y++)for(let x=2;x<49;x++){
   if((x-25)**2+(y-25)**2<22*22&&(x+y)%2===0&&y>23)dot(x,y,orange)
 }
 oval(26,41,18,3,orange)
 oval(26,40,15,2,shade)
 if(i===0){
   // Cathode-ray terminal.
   box(17,30,18,9,black);box(19,32,14,5,shade)
   box(14,37,24,4,black);box(16,37,20,2,paper)
   box(8,11,36,20,black);box(10,9,32,24,black)
   box(10,11,32,20,shade);box(10,11,29,19,paper);box(10,11,29,2,cream)
   box(12,13,25,15,black);box(13,14,23,13,plum)
   for(let n=0;n<5;n++){box(16+n,16+n,2,1,hot);box(16+n,24-n,2,1,hot)}
   box(23,23,7,2,gold);box(34,29,3,1,red)
   for(let y=15;y<29;y+=3)box(40,y,2,1,plum)
 }else if(i===1){
   // Stacked servers, with a raised top and lights on each front panel.
   for(let j=0;j<7;j++){box(9+j,15-j,28,2,black);if(j>0&&j<6)box(11+j,15-j,24,1,j<3?red:hot)}
   for(let j=0;j<3;j++){
     const y=15+8*j
     for(let a=0;a<7;a++){box(35+a,y-a,2,10,black);if(a>0&&a<6)box(36+a,y-a,1,8,shade)}
     box(8,y,29,10,black);box(10,y+1,25,7,plum2);box(10,y+1,25,1,hot)
     box(12,y+3,12,3,black);box(13,y+4,6+j*2,1,orange)
     box(31,y+4,2,2,cream);box(27,y+4,2,2,j===1?red:gold)
   }
 }else if(i===2){
   // Disk pack.
   for(let j=2;j>=0;j--){
     const y=14+9*j
     oval(25,y+5,15,5,black);box(10,y,31,6,black)
     oval(25,y+5,13,4,shade);box(12,y,27,6,shade)
     oval(23,y+4,11,4,red);box(12,y,20,6,red)
     box(15,y,3,6,orange);box(20,y+5,1,3,hot);box(34,y+4,2,2,paper)
     oval(25,y,15,5,black);oval(25,y,13,4,paper);oval(25,y-1,11,3,cream)
     oval(25,y,6,2,orange);oval(25,y,3,1,black)
   }
 }else{
   // Machine vision sensor.
   for(let k=0;k<7;k++){
     const d=13+4*k
     box(d,8,2,35,black);box(8,d,35,2,black)
   }
   box(11,11,29,29,black);box(13,13,25,25,shade);box(13,13,24,24,red)
   box(13,13,24,1,hot);box(13,13,1,24,hot);box(15,15,21,21,black)
   for(let n=-10;n<=10;n++){
     let d=round(7*Math.cos(Math.abs(n)*Math.PI/22))
     box(25+n,25-d,1,2*d+1,cream)
   }
   oval(25,25,6,6,red);oval(25,25,4,4,plum);oval(25,25,2,2,black)
   box(26,22,2,3,cream)
 }
 glint(p,39,9);glint(p,10,38)
 return p
}
const tools=[
 ['languages','Languages',['Python · Java · TypeScript','JavaScript · SQL · C'],['Python · Java · C','TypeScript · SQL','JavaScript']],
 ['backend','Backend',['asyncio · FastAPI · Node.js','Kafka · Redis · Temporal · Docker'],['asyncio · FastAPI','Node.js · Kafka · Redis','Temporal · Docker']],
 ['databases','Databases',['PostgreSQL · pgvector','Neo4j · MySQL'],['PostgreSQL','pgvector · Neo4j','MySQL']],
 ['data','Data and ML',['NumPy · SciPy · pandas','PyTorch · scikit-learn · OpenCV'],['NumPy · SciPy','pandas · PyTorch','scikit-learn · OpenCV']]
]
for(const [i,[slug,name,lines,compact]] of tools.entries()){
 const obj=item(i)
 for(const small of [false,true]){
   const w=small?125:242,h=small?115:66
   const p=pixelLayer(w,h),{box,line}=p
   box(0,0,w,h,black)
   box(2,2,w-4,h-5,shade)
   box(2,2,w-5,h-7,orange)
   box(2,2,w-6,h-8,cream)
   box(3,h-7,w-7,1,paper)
   for(let k=0;k<13;k++)checker(p,2,h-19+k,k+1,1,paper)
   arrow(p,w-18,9,'c92b1b')
   const x=small?round((w-widthOf(name))/2):60
   title(p,name,x,small?54:10,black)
   const desc=(small?compact:lines).map((s,j)=>text(small?62:x,(small?77:36)+j*13,s,small?10.2:10,plum,small?'middle':'start',500)).join('')
   save(slug+(small?'-small':''),w,h,name+' · '+lines.join(' · '),p.svg()+obj.svg(small?36:4,small?1:6)+desc)
 }
}


// A single, two-way link between the cover treatments.
for(const manga of [true,false]){
 const label=manga?'Manga edition':'Pixel edition'
 const w=manga?138:125,p=pixelLayer(w,21),{box,line,oval}=p
 box(0,0,w,21,black);box(1,1,w-2,18,plum2);box(1,2,w-2,15,plum)
 box(0,0,3,21,red);box(w-3,0,3,21,red)
 if(manga){
   box(10,5,6,10,cream);box(17,5,6,10,cream)
   box(11,6,4,3,black);box(18,9,4,5,black);box(11,10,4,4,shade);box(18,6,4,2,shade)
   line(11,10,14,13,black);line(19,10,21,13,hot)
 }else{
   for(let j=0;j<3;j++)for(let i=0;i<3;i++)box(11+i*4,5+j*4,3,3,[hot,gold,cream][(j+i)%3])
 }
 title(p,label,29,5)
 arrow(p,w-17,6)
 save(manga?'view-manga':'view-pixel',w,21,label,p.svg())
}

for(const small of [true,false]){
 const w=small?232:484,h=small?40:35,p=pixelLayer(w,h),{box,line,oval}=p
 box(0,0,w,h,black)
 for(let x=0;x<60;x++)checker(p,x,0,1,h, x<14?plum2:plum)
 const cx=small?21:29,cy=round(h/2)
 for(let j=0;j<6;j++){
   box(cx-11+j,cy-8+j,23-j*2,2,orange)
   box(cx-9+j,cy-8+j,19-j*2,1,plum)
 }
 box(cx-2,cy-1,5,9,orange);box(cx,cy,2,8,gold);box(cx-6,cy+8,13,2,orange)
 oval(cx,cy-5,7,7,orange);box(cx-7,cy-10,15,6,orange);box(cx-4,cy-11,8,11,gold)
 box(cx-8,cy-11,17,2,cream);box(cx-4,cy-9,2,6,cream);glint(p,cx+7,cy-10)
 const x=small?44:65
 title(p,'LeetCode Knight',x,small?7:12,gold)
 const desc=text(small?x:213,small?31:21,'694 solved   ·   1,876 peak rating',small?10.4:11.5,cream,'start',600)
 arrow(p,w-21,cy-5)
 save('knight'+(small?'-small':''),w,h,'LeetCode Knight · 694 solved · Peak rating 1,876',p.svg()+desc)
}

for(const small of [true,false]){
 const w=small?222:452,h=29,p=pixelLayer(w,h),{box,line,oval}=p
 box(0,0,w,h,black)
 for(let j=0;j<h;j++){
   const edge=(small?47:92)-round(j*.52)
   box(0,j,edge,1,shade);box(edge-2,j,2,1,red)
   box(0,j,edge-int(4,20),1,plum2)
 }
 const c=small?19:40
 for(let i=0;i<16;i++)box(c-i,2+i,2*i+1,18,black)
 box(c-2,0,5,8,black)
 for(let x of [c-5,c+5]){oval(x,16,3,3,red);oval(x,16,1,2,cream);box(x,15,1,3,black)}
 title(p,'After the credits',small?51:106,10,cream)
 fold(p,w-16,15)
 save('credits'+(small?'-small':''),w,h,'After the credits',p.svg())
}
