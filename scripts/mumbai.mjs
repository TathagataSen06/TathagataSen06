// Draw two sizes of the profile header. Run with Node 22+ from any directory.
// Each layer is an indexed pixel drawing. The SVG animates only the moving layers.
import { writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

let seed = 438
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
const int = (a, b) => a + Math.floor(random() * (b - a + 1))
const pick = a => a[int(0, a.length - 1)]
const round = Math.round

function uint(n) {
  const r = Buffer.alloc(4)
  r.writeUInt32BE(n)
  return r
}

function chunk(label, payload) {
  const bytes = Buffer.concat([Buffer.from(label), payload])
  return Buffer.concat([uint(payload.length), bytes, uint(crc32(bytes))])
}

function pixelLayer(w, h) {
  const pixels = Buffer.alloc(w * h), palette = new Map([['000000', 0]])
  function ink(colour) {
    if (!palette.has(colour)) palette.set(colour, palette.size)
    return palette.get(colour)
  }
  function dot(x, y, colour) {
    x = round(x)
    y = round(y)
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = ink(colour)
  }
  function box(x, y, width, height, colour) {
    for (let j = round(y); j < round(y + height); j++) {
      for (let i = round(x); i < round(x + width); i++) dot(i, j, colour)
    }
  }
  function line(x1, y1, x2, y2, col) {
    const len = Math.ceil(Math.max(Math.abs(x2-x1), Math.abs(y2-y1), 1))
    for (let n = 0; n <= len; n++) dot(x1 + (x2-x1)*n/len, y1 + (y2-y1)*n/len, col)
  }
  function oval(x, y, rx, ry, col) {
    for (let j = -ry; j <= ry; j++) {
      const s = round(rx * Math.sqrt(1 - (j/ry)**2))
      line(x-s, y+j, x+s, y+j, col)
    }
  }
  function type(words, x, y, size, col, glyphs) {
    for (const letter of words) {
      const rows = glyphs[letter].split('/')
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) if (row[i] === '#') box(x+i*size, y+j*size, size, size, col)
      })
      x += (rows[0].length + 1) * size
    }
  }
  // Upscale before embedding so browsers that interpolate SVG images keep sharp edges.
  function svg(x = 0, y = 0) {
    const scale = 3
    if (palette.size > 256) throw Error('Layer exceeds indexed colour limit')
    const rows = []
    for (let j = 0; j < h; j++) {
      const row = Buffer.alloc(1 + w*scale)
      for (let i = 0; i < w; i++) row.fill(pixels[j*w+i], 1+i*scale, 1+(i+1)*scale)
      for (let n = 0; n < scale; n++) rows.push(row)
    }
    const png = Buffer.concat([
      Buffer.from('89504e470d0a1a0a','hex'),
      chunk('IHDR', Buffer.concat([uint(w*scale), uint(h*scale), Buffer.from([8,3,0,0,0])])),
      chunk('PLTE', Buffer.from([...palette.keys()].join(''), 'hex')),
      chunk('tRNS', Buffer.from([0])),
      chunk('IDAT', deflateSync(Buffer.concat(rows), {level:9})),
      chunk('IEND', Buffer.alloc(0)),
    ])
    return `<image width="${w}" height="${h}" x="${x}" y="${y}" href="data:image/png;base64,${png.toString('base64')}"/>`
  }
  return {dot, box, line, oval, type, svg}
}

// Two sets of hand-lettered bitmap glyphs, for the sky and the station roundel.
const title = {
  T:'########/########/...##.../...##.../...##.../...##.../...##.../...##.../...##...',
  a:'....../....../.####./....##/.#####/##..##/##..##/##..##/.#####',
  t:'.##../.##../#####/.##../.##../.##../.##../.##../..###',
  h:'##..../##..../#####./##..##/##..##/##..##/##..##/##..##/##..##',
  g:'....../....../.#####/##..##/##..##/##..##/##..##/##..##/.#####/....##/.####.',
  S:'.#####./##...##/##...../##...../.#####./.....##/.....##/##...##/.#####.',
  e:'....../....../.####./##..##/##..##/######/##..../##...#/.####.',
  n:'....../....../#####./##..##/##..##/##..##/##..##/##..##/##..##',
  ' ':'...'
}
const sign = {
  M:'#...#/##.##/#.#.#/#...#/#...#',
  U:'#..#/#..#/#..#/#..#/.##.',
  B:'###./#..#/###./#..#/###.',
  A:'.##./#..#/####/#..#/#..#',
  I:'#/#/#/#/#'
}

function skyline(w, h, phone) {
  seed = 8703
  const scene = pixelLayer(w,h)
  const {box, dot, line, oval, type} = scene
  const sx = phone ? 233 : 383
  const sy = 84, radius = phone ? 23 : 26
  const sky = [
    [0,'302657'], [4,'392d64'], [10,'45336f'], [16,'543978'],
    [23,'643e82'], [30,'73458c'], [36,'894c93'], [42,'9e5397'], [47,'b45b99'],
    [52,'ca6399'], [58,'e47196'], [64,'f48091'], [69,'fc8e89'], [75,'ffa282'],
    [82,'ffb375'], [89,'ffc275'], [97,'ffd48a'], [105,'ffe6a1']
  ]
  for (const [i,[y,c]] of sky.entries()) box(0,y,w,(sky[i+1]?.[0] ?? 116)-y,c)
  // Break up flat colour boundaries with a few dithered pixels.
  for (const [i,[y,c]] of sky.entries()) {
    if (i===0) continue
    for (let x=0; x<w; x+=2) {
      if (random()<0.40) dot(x,y-1,c)
      if (random()<0.32) dot(x+1,y,sky[i-1][1])
    }
  }
  for (let i=0; i<w/5; i++) {
    const x=int(0,w-1), y=int(0,43)
    if (x < (phone ? 196 : 298) && y > 13) continue
    dot(x,y,pick(['be95c6','856ba8','9f7ab5','dcb2cf','ffdebf']))
  }
  for (const [x,y] of [[w-31,31],[w-167,10],[w-100,23],[40,12]]) {
    line(x-1,y,x+1,y,'edb1cc')
    line(x,y-1,x,y+1,'edb1cc')
    dot(x,y,'ffe4c7')
  }

  // Broken cloud banks with underlit edges. Keep open sky around the letters.
  function cloud(x,y,length,height,tones) {
    const outline = Array.from({length}, (_,i) => {
      const t=i/length
      return Math.sin(Math.PI*t)**0.7 * (0.44+0.22*Math.sin(t*19)+0.18*Math.sin(t*9)+0.16*Math.cos(t*49)+random()*0.1)
    })
    for(let i=0;i<length;i++) {
      const t=i/length, bottom = y - Math.floor(t*3) + (random()<0.06 ? 1:0)
      const rise = round(outline[i]*height)
      if (rise > 0) {
        line(x+i,bottom-rise,x+i,bottom,tones[1])
        if (rise>2) line(x+i,bottom-rise,x+i,bottom-Math.ceil(rise*0.45),tones[0])
        if (random() > .12) dot(x+i,bottom,tones[2])
      }
    }
    for(let n=0;n<length/6;n++) {
      const xx=int(-6,length)
      box(x+xx,y+int(1,5)-round(xx*3/length),int(1,13),1,pick(tones.slice(1)))
    }
  }
  cloud(w-132,51,176,19,['704183','a15092','e478a2'])
  cloud(w-69,41,124,22,['513875','743f85','a14c92'])
  cloud(-48,65,phone?100:158,18,['884588','b5538f','f37c94'])
  cloud(sx-(phone?99:140),66,phone?72:106,10,['bf5493','e76995','ff99a2'])
  cloud(sx+18,75,96,10,['e3648c','f6818d','ffb295'])
  cloud(100,78,phone?40:116,6,['ef798c','fc908b','ffc087'])
  oval(sx,sy,radius+4,radius+4,'ffae72')
  oval(sx,sy,radius+2,radius+2,'ffd179')
  oval(sx,sy,radius,radius,'ffefad')
  oval(sx,sy-1,radius-1,radius-1,'fff5c5')
  for (const [dx,dy,n,col] of [[-42,-10,30,'ffc080'],[-31,-8,12,'ffd181'],[14,0,31,'ffd382'],[19,2,33,'ffb47c'],[-44,12,68,'ffe29e'],[-37,16,43,'ffc379'],[-20,18,63,'ffb875']]) box(sx+dx,sy+dy,n,1,col)

  // Distant hazy shoreline and layers of apartment blocks.
  for (let j=0;j<2;j++) {
    let x=-1
    while(x<w) {
      const a=int(2,7)
      const lift=Math.min(1,Math.abs(x-sx)/100)
      const roof=112-int(1,4)-round(int(1,11)*lift) - (j?0:6)
      box(x,roof,a,115-roof,j?'c36c8a':'e78487')
      if (random()<0.35) box(x+1,roof-2,2,2,j?'c36c8a':'e78487')
      x+=a+int(0,2)
    }
  }
  function building(x,base,a,b,level,style=0) {
    const [shadow,normal,light,dark,glass,lamp] = [
      ['925185','a05488','d17289','814d84','c4769b','ffb67e'],
      ['633f78','764780','bc5b8b','503a72','98568e','ffb781'],
      ['3a2d5f','4e366c','975180','302750','684178','ffcc87'],
      ['281f46','32244f','6d3f69','271d44','523268','f99a73']
    ][level]
    const y=base-b, side=Math.max(2,Math.floor(a*.28)), toward=x<sx
    box(x,y,a,b,normal)
    box(x+(toward?0:a-side),y,side,b,shadow)
    line(x,y,x+a-1,y,light)
    box(x+(toward?a-1:0),y,1,b,light)
    if(style===1||style===3) {
      box(x+2,y-3,a-4,3,normal)
      box(x+2,y-4,a-4,1,light)
      box(x+3,y-5,2,1,shadow)
    }
    if(style===2||style===3) {
      line(x+2,y,x+2,y-int(5,10),dark)
      box(x+1,y-2,3,2,shadow)
    }
    for (let row=y+2;row<base-1;row+=level===0?3:4) {
      if (style===2) box(x,row-1,a-1,1,dark)
      for(let i=x+1;i<x+a-2;i+=3) {
        const c=random()<.19?lamp:pick([glass,dark,shadow])
        box(i,row,level>1?2:1,style===1?2:1,c)
      }
    }
    if (style===1) box(x+3,y,1,b,shadow)
  }
  for(let layer=0;layer<3;layer++) {
    let x=-2
    while(x<w) {
      const a=int(5,10)+layer*2
      const far=x>w-65 || x<(phone?109:230)
      if(far) {
        const fall=Math.min(1,Math.abs(x-(phone?140:244))/86)
        const top=int(6,15)+round((2-layer)*7*fall)
        building(x,115,a,top,layer,int(0,2))
      }
      x+=a+int(0,2)
    }
  }
  const roofs=phone?[[2,18,32],[23,14,41],[43,17,36],[66,13,51],[83,13,45],[107,15,29],[126,9,23],[w-23,16,33]] :
    [[2,20,44],[23,13,29],[43,14,40],[61,19,50],[85,15,44],[115,24,34],[146,12,45],[161,13,50],[177,11,45],[202,16,35],[229,10,22],[w-53,11,33],[w-35,16,51],[w-11,15,38]]
  roofs.forEach(([x,a,b],i)=>building(x,115,a,b,i%4===0?1:2,i%4))
  for (let x=-6;x<(phone?135:242);x+=int(13,21)) building(x,116,int(10,25),int(6,21),3,int(0,3))
  for (let x=w-61;x<w;x+=14) building(x,116,int(12,17),int(10,24),3,int(0,3))
  box(0,114,w,2,'6f4675')
  for(let i=0;i<115;i++) box(int(0,w),114,int(1,3),1,pick(['ffa26c','ffd08a','d67386','a35783']))


  // Water and sun path across the bay.
  for(let y=116;y<145;y++) {
    const k=y-116
    box(0,y,w,1,['ec7d87','cd6686','ab5487','82457f','563576','37285c'][Math.min(5,Math.floor(k/4))])
    for(let i=0;i<w*.095;i++) {
      const x=int(0,w)
      box(x,y,int(1,10),1,pick(k<10?['aa5383','e57982','f99582','904782']:['874779','49326b','ad537c','593768']))
    }
    for(let i=0;i<12;i++){
      const x=sx+int(-37-k,37+k)
      box(x,y,int(1,9),1,pick(['ffab77','ff8b7f','ffb477']))
    }
    for(let i=0;i<7;i++) box(sx+int(-21,18),y,int(1,9),1,pick(['ffec9a','ffb367','ffe890','ffce79']))
  }
  for (const x of [26,57,82,124,w-36,w-49]) {
    for(let y=117;y<137;y+=2) box(x+int(-4,4),y,int(1,4),1,pick(['ffb087','ff8a6f','fdce88']))
  }
  // Paired pylons and the cable fans on the Bandra–Worli Sea Link.
  const spans = phone ? [[150,78,39],[183,59,53],[273,87,27]] :
      [[253,84,38],[289,64,55],[310,58,61],[428,84,35],[440,81,39]]
  const night='362149', steel='774167'
  for (const [x,y,len] of spans) {
    for (const direction of [-1,1]) {
      for (let j=0; j<7; j++) {
        const to=x+direction*round(len*(.95-.11*j))
        line(x+direction,y+3+j*2,to,109,(j%2===0?'94506d':'ac5c73'))
      }
    }
  }
  for(let x=(phone?112:195);x<w;x+=22) {
    box(x,112,3,6,night)
    box(x-1,112,5,2,night)
    box(x,118,4,1,steel)
    if(x<(phone?132:229)||x>w-68) box(x,115,6,2,night)
  }
  box(phone?110:200,109,w,3,night)
  box(phone?110:200,109,w,1,'bd6280')
  for(let x=phone?110:200;x<w;x+=11) {
    box(x,107,1,3,night)
    box(x,107,2,1,'fff4af')
    if (random()<.3) box(x+4,108,3,1,pick(['fff8d9','fb7159','592748']))
  }
  for(const [x,y] of spans) {
    const s=y<75 ? 1 : .67
    for(const dir of [-1,1]) {
      for(let i=0;i<(s===1?3:2);i++) {
        line(x+dir+i,y,x+dir*round(6*s)+i,109,night)
        line(x+dir*round(6*s)+i,109,x+dir*round(4*s)+i,118,night)
      }
    }
    box(x-1,y,4,3,night)
    box(x-round(5*s),117,round(10*s)+3,2,night)
    line(x+2,y,x+7*s,109,steel)
    dot(x,y-1,'ff5148')
    if (s===1) box(x-3,93,8,2,night)
  }

  const size=phone ? 2 : 3
  const tx=phone ? 13 : 29, ty=phone ? 21 : 23
  type("Tathagata Sen",tx+1,ty+2,size,'51305e',title)
  type("Tathagata Sen",tx,ty,size,'fff2d0',title)
  return scene.svg()
}


function railway(w, phone) {
  const track = pixelLayer(w,168)
  const {box, dot, line, oval, type} = track
  const ink = '15132c', rim = '573052'
  // A low retaining wall, two rails, and a station platform.
  box(0,157,w,12,ink)
  box(0,158,w,1,'784366')
  box(0,160,w,1,'41284d')
  for(let x=0;x<w;x+=7) box(x,160,5,1,'2a2042')
  for(let i=0;i<w/2;i++) box(int(1,w),int(163,167),int(1,5),1,pick(['201836','2a1f40','4d2f53']))
  for(let x=1;x<w;x+=14) {
    box(x,137,1,13,'32204b')
    box(x-1,137,3,1,'332044')
  }
  box(0,139,w,1,'2a1b38')
  box(0,143,w,14,'2a1b38')
  // Catenary wires.
  const posts = [phone ? 5 : 11,phone ? w-15 : w-64,w+75]
  for(let p=0;p<posts.length-1;p++) {
    const a=posts[p], b=posts[p+1]
    for(let x=a;x<b;x++) {
      const t=(x-a)/(b-a)
      const y=119+round(10*4*t*(1-t))
      dot(x,y,'4d2847')
      if((x-a)%38===18) line(x,y,x,130,'613455')
    }
    if(a>0) {
      box(a-2,112,4,46,ink)
      box(a+1,113,1,43,rim)
      box(a-4,114,8,2,ink)
      for(let y=118;y<157;y+=6) box(a-1,y,1,3,'583052')
      box(a-14,119,29,2,ink)
      line(a-12,119,a,126,ink)
      line(a+11,119,a,126,ink)
      line(a+3,116,a+10,119,ink)
    }
  }
  box(0,130,w,1,'38223e')
  return track.svg()
}

function suburbanTrain() {
  const train = pixelLayer(558,29)
  const {box, dot, line} = train
  const rail='23182f', black='20172d', burgundy='652848', plum='8d3762', violet='bc4684'
  for(let i=0;i<6;i++) {
    const x=i*93
    box(x+1,9,94,14,rail)
    box(x+2,24,86,3,black)
    box(x+6,6,77,1,'b77a77')
    if (i===1 || i===4) {
      line(x+35,6,x+43,3,rail)
      line(x+43,3,x+38,0,rail)
      box(x+33,0,11,1,rail)
    }
    for (const dx of [16,26,51,61]) box(x+dx,5,7,1,'794562')
    box(x+2,7,86,2,'513053')
    box(x,9,90,15,'ebad8f')
    box(x,10,90,2,'ffdaab')
    box(x,20,90,4,violet)
    box(x,23,90,2,burgundy)
    for (const dx of [3,23,34,53,64,82]) {
      const a=x+dx, length=dx===3||dx===82?6:9
      box(a,12,length,7,rail)
      box(a+1,13,length-2,4,pick(['ffb464','ffdb85','ffcb77','de836e']))
      box(a+1,13,length-2,1,'ffefb5')
      if (int(0,3)>0) {
        const px=a+int(1,length-3)
        box(px,15,2,3,'493047')
        box(px-1,17,4,1,'493047')
      }
      if (length>6) box(a+4,12,1,6,'4e3550')
      box(a,19,length,1,'cf7d71')
    }
    for (const dx of [11,44,74]) {
      box(x+dx,10,7,14,burgundy)
      box(x+dx+1,11,5,13,plum)
      box(x+dx+1,12,5,6,black)
      box(x+dx+2,13,3,4,'f29c60')
      box(x+dx+3,11,1,13,burgundy)
      box(x+dx+1,24,5,1,'cd7280')
    }
    box(x+19,11,2,11,plum)
    box(x+13,25,9,4,black)
    box(x+65,25,9,4,black)
    for(const dx of [14,19,66,71]) box(x+dx,26,2,1,'683651')
  }
  for (let side=0;side<2;side++){
    const x=side===0 ? 0:554
    box(x,10,4,13,'ffc453')
    box(x,12,4,6,black)
    box(x,19,4,2,side===0?'ff5056':'fff4b5')
    box(x,22,4,3,'a94e44')
    box(x,24,4,3,rail)
    dot(x+2,9,'fbc560')
  }
  return train.svg(-29,130)
}

function foreground(w,phone) {
  const front=pixelLayer(w,168)
  const {box,dot,line,oval,type}=front
  const black='100f25',edge='623253'
  const cx = phone ? 29:48
  box(cx-1,141,3,26,black)
  box(cx-6,166,13,2,black)
  oval(cx,144,16,16,black)
  oval(cx,143,15,15,'f9bd9e')
  oval(cx,143,14,14,'ce344c')
  oval(cx,143,10,10,'ffedc7')
  box(cx-19,138,39,11,black)
  box(cx-18,138,37,10,'fbc8a6')
  box(cx-17,139,35,8,'262559')
  type('MUMBAI',cx-14,140,1,'fff8d6',sign)
  // A station cat on an electrical cabinet.
  const c = w-(phone?40:90)
  box(c-13,151,29,17,'211830')
  box(c-13,152,2,16,'714161')
  box(c-14,150,31,2,black)
  box(c-14,150,31,1,'9a5459')
  box(c+6,155,7,9,'322141')
  for(let i=0;i<4;i++) box(c+7,156+i*2,5,1,black)
  oval(c,145,5,5,black)
  box(c-4,139,6,10,black)
  box(c-5,136,7,5,black)
  box(c-5,134,1,3,black)
  box(c-4,135,1,2,black)
  box(c+1,134,1,3,black)
  box(c,135,1,2,black)
  box(c+3,148,8,2,black)
  box(c+9,146,2,3,black)
  dot(c+9,145,black)
  dot(c-4,138,'ffc477')
  box(c-6,149,10,1,black)
  // Foliage along the tracks.
  for(const side of [0,1]) {
    const width=side?(phone?27:53):18
    for(let i=0;i<width;i++) {
      const x=side?w-1-i:i, y=167-round((width-i)*.54)-int(1,6)
      box(x,y,1,168-y,black)
      for(let j=0;j<4;j++) box(x+int(-2,2),y-int(0,3),int(1,3),2,pick([black,black,'291832']))
    }
  }
  return front.svg()
}

function movement(w,phone) {
  const sx=phone?233:383
  let glints='', birds='', stars=''
  for(let i=0;i<3;i++) {
    let path=''
    for(let j=0;j<14;j++) {
      const x=sx+int(-39,32),y=int(118,135)
      path+=`M${x} ${y}h${int(1,8)}v1H${x}z`
    }
    glints+=`<path class="glint" style="animation-delay:-${i*.7}s" d="${path}" fill="#fff2b0"/>`
  }
  for(const [x,y,d] of [[sx-22,41,0],[sx-6,36,.4],[sx-2,45,.65],[sx+14,40,.1],[sx+25,33,.55]]) {
    birds+=`<g transform="translate(${x} ${y})"><path class="wings" style="animation-delay:-${d}s" d="M-4 -2h2v1h2v1h1v-1h2v-1h2v1H3v1H1v1H0V0h-2v-1h-2Z"/></g>`
  }
  for(const [x,y] of [[w-31,31],[w-167,10],[w-100,23],[40,12]]) {
    stars+=`<path class="glint" style="animation-delay:-${int(1,20)/10}s" d="M${x-2} ${y}h5v1h-5zM${x} ${y-2}v5h1v-5z" fill="#fff1d1"/>`
  }
  return `<g shape-rendering="crispEdges">${stars}${glints}<g class="flock" fill="#41234c">${birds}</g></g>`
}

for (const phone of [false, true]) {
  const w = phone ? 304 : 512, h=168
  const sky=skyline(w,h,phone)
  const src = `<svg xmlns="http://www.w3.org/2000/svg" width="${w*3}" height="${h*3}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<title id="title">Tathagata Sen</title>
<desc id="desc">The Mumbai local goes by at sunset. A small cat watches the train, with the Bandra–Worli Sea Link across the bay.</desc>
<style>
.glint {opacity:.48}
@media (prefers-reduced-motion: no-preference) {
  .flock {animation:flight 30s linear infinite}
  .wings {animation:flap 1.2s steps(2,end) infinite}
  .glint {animation:twinkle 2.1s steps(4,end) infinite}
  .local {animation:ride ${phone?17:21}s linear -10s infinite}
}
@keyframes ride {from{transform:translateX(-${phone?601:572}px)}to{transform:translateX(${w+104}px)}}
@keyframes twinkle {0%,100%{opacity:.05}50%{opacity:.91}}
@keyframes flight {0%{transform:translate(32px,7px);opacity:0}10%,85%{opacity:1}100%{transform:translate(-76px,-21px);opacity:0}}
@keyframes flap {0%,100%{transform:scaleY(1)}50%{transform:scaleY(-1)}}
</style>
${sky}
${movement(w,phone)}
${railway(w,phone)}
<g class="local">${suburbanTrain()}</g>
${foreground(w,phone)}
</svg>
`
  writeFileSync(new URL(`../assets/mumbai${phone?'-small':''}.svg`,import.meta.url),src)
}
