// Penyusun byte ESC/POS untuk struk thermal (58mm = 32 kolom, 80mm = 48 kolom).
// Tanpa dependensi Electron; gambar sudah berupa raster 1-bit.

const ESC = 0x1b
const GS = 0x1d

const CMD = {
  init: Buffer.from([ESC, 0x40]),
  left: Buffer.from([ESC, 0x61, 0]),
  center: Buffer.from([ESC, 0x61, 1]),
  boldOn: Buffer.from([ESC, 0x45, 1]),
  boldOff: Buffer.from([ESC, 0x45, 0]),
  tallOn: Buffer.from([GS, 0x21, 0x01]),
  tallOff: Buffer.from([GS, 0x21, 0x00]),
  feed: Buffer.from([ESC, 0x64, 3]),
  cut: Buffer.from([GS, 0x56, 0x41, 0x03])
}

export const paperColumns = (paperSize) => (paperSize === 'MM80' ? 48 : 32)
export const paperDots = (paperSize) => (paperSize === 'MM80' ? 576 : 384)

// Printer thermal umumnya hanya mengenal ASCII
const clean = (value) =>
  String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .normalize('NFKD')
    .replace(/[^\S\n]/g, ' ')
    .replace(/[^\x20-\x7e\n]/g, '')

const wrap = (value, width) =>
  clean(value)
    .split('\n')
    .flatMap((paragraph) => {
      const lines = []
      let current = ''
      paragraph.split(' ').forEach((word) => {
        const next = current ? `${current} ${word}` : word
        if (next.length <= width) {
          current = next
          return
        }
        if (current) lines.push(current)
        let rest = word
        while (rest.length > width) {
          lines.push(rest.slice(0, width))
          rest = rest.slice(width)
        }
        current = rest
      })
      lines.push(current)
      return lines
    })

// Nama di kiri, nominal rata kanan; bila tidak muat, nominal turun ke baris baru
const columns = (left, right, width, indent) => {
  const pad = indent ? '  ' : ''
  const amount = clean(right)
  const lines = wrap(left, width - pad.length).map((l) => pad + l)
  const last = lines[lines.length - 1]
  if (last.length + amount.length + 1 <= width) {
    lines[lines.length - 1] = last + amount.padStart(width - last.length)
  } else {
    lines.push(amount.padStart(width))
  }
  return lines
}

const infoLines = (label, value, width) => {
  const head = `${clean(label).padEnd(10)}: `
  return wrap(value, width - head.length).map(
    (l, i) => (i === 0 ? head : ' '.repeat(head.length)) + l
  )
}

/** Raster "GS v 0". image = { width, height, data } dengan 1 bit per titik */
const rasterCommand = ({ width, height, data }) => {
  const bytes = Math.ceil(width / 8)
  return Buffer.concat([
    Buffer.from([GS, 0x76, 0x30, 0, bytes & 0xff, bytes >> 8, height & 0xff, height >> 8]),
    data
  ])
}

export const buildEscposReceipt = (blocks, { paperSize = 'MM58', cut = true } = {}) => {
  const width = paperColumns(paperSize)
  const out = [CMD.init]
  const print = (lines) => out.push(Buffer.from(`${lines.join('\n')}\n`, 'latin1'))

  blocks.forEach((block) => {
    if (block.bold) out.push(CMD.boldOn)
    if (block.big) out.push(CMD.tallOn)

    if (block.type === 'sep') print([(block.char || '-').repeat(width)])
    else if (block.type === 'info') print(infoLines(block.label, block.value, width))
    else if (block.type === 'row') {
      print(columns(block.left, block.right, width, block.indent))
    } else if (block.type === 'text') {
      out.push(block.align === 'center' ? CMD.center : CMD.left)
      print(wrap(block.text, width))
      out.push(CMD.left)
    } else if (block.raster) {
      out.push(CMD.center, rasterCommand(block.raster), CMD.left)
    }

    if (block.big) out.push(CMD.tallOff)
    if (block.bold) out.push(CMD.boldOff)
  })

  out.push(CMD.feed)
  if (cut) out.push(CMD.cut)
  return Buffer.concat(out)
}
