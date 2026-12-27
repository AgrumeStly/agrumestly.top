// Usage: node export.cjs <HanDuctus directory>. Requires Playwright and Chrome.
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { writeFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const { join } = require('node:path')

async function run() {
  const server = spawn(process.execPath, ['examples/serve.mjs', '18385'], {
    cwd: process.argv[2], windowsHide: true
  })
  let browser
  try {
    await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw Error('Server failed') })])
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const page = await browser.newPage()
    await page.goto('http://127.0.0.1:18385/player/model.mjs')
    const { columns, png } = await page.evaluate(async () => {
      const { buildIndex } = await import('./model.mjs')
      const { createClean } = await import('./clean.mjs')
      await import('./ink.js')
      const base = '/works/lanting/shenlong/'
      const get = async file => (await fetch(base + file)).json()
      const whole = buildIndex(await get('index.json')).handoff()
      const compressed = await fetch(base + 'ink.bin')
      const ink = await new Response(compressed.body.pipeThrough(new DecompressionStream('gzip'))).json()
      const clean = await createClean(whole, ink, InkPlayback, await get('clean/glyphs.json'))
      const { manifest, load } = clean(whole)
      const canvas = document.createElement('canvas')
      ;[canvas.width, canvas.height] = whole.source.imageSize
      const context = canvas.getContext('2d')
      const frame = context.createImageData(canvas.width, canvas.height)
      const columns = manifest.lines.map(line => {
        const [x, y, w] = line.box
        const { segments, rgba } = load(line)
        const events = []
        for (const { samples: s } of segments) {
          for (let i = 0; i < s.length; i += 4) {
            if (!s[i + 3]) continue
            const p = s[i]
            const position = (y + Math.floor(p / w)) * canvas.width + x + p % w
            const alpha = s[i + 3]
            const time = s[i + 1] + s[i + 2]
            events.push([time, position, alpha])
            if (frame.data[4 * position + 3]) throw Error('Duplicate pixel')
            frame.data[4 * position + 3] = alpha
            rgba[4 * p + 3] -= alpha
          }
        }
        if (rgba.some((v, i) => i % 4 === 3 && v)) throw Error('Missing pixels')
        events.sort((a, b) => a[0] - b[0] || a[1] - b[1])
        // Store exact half-millisecond times once per group, followed by packed pixels.
        const data = [line.startMs, line.endMs, x + Math.floor(w / 2), 0]
        let previous = -1, last = 0
        for (const [time, pos, alpha] of events) {
          if (time !== previous) data.push(time - previous)
          data.push((alpha << 24) | ((pos - last) & 0xffffff))
          last = pos
          previous = time
        }
        data[3] = data.length
        const bytes = new Uint8Array(Uint32Array.from(data).buffer)
        let str = ''
        for (let i = 0; i < bytes.length; i += 16384) str += String.fromCharCode(...bytes.subarray(i, i + 16384))
        return btoa(str)
      })
      context.putImageData(frame, 0, 0)
      return { columns, png: canvas.toDataURL().split(',')[1] }
    })
    const data = Buffer.concat(columns.map(c => Buffer.from(c, 'base64')))
    writeFileSync(join(__dirname, 'ink.bin'), gzipSync(data, { level: 9 }))
    writeFileSync(join(__dirname, 'scroll.png'), Buffer.from(png, 'base64'))
    console.log(columns.length, data.length, data.readUInt32LE(0), data.readUInt32LE(8))
  } finally {
    await browser?.close()
    server.kill()
  }
}
run()
