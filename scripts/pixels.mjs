// Minimal indexed pixel canvas for the profile artwork.
import { deflateSync, crc32 } from 'node:zlib'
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

export function pixelLayer(w, h) {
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

