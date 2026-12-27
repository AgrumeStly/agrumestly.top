// HanDuctus Shenlong edition. Provenance and binary format: assets/lanting/README.md.
const speed = 1
const mobileHeight = 0.9
const panMs = 1350
const plateWidth = 4513
// Original ink bounds [80, 12]–[4045, 1441], with a small transparent margin.
const left = 64, width = 4000, height = 1460
const asset = name => new URL('../assets/lanting/' + name, import.meta.url)

async function readColumns(signal) {
  const response = await fetch(asset('ink.bin'), { signal, priority: 'low' })
  if (!response.ok) throw Error('Ink data unavailable')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const data = new Uint32Array(await new Response(stream).arrayBuffer())
  const columns = []
  for (let i = 0; i < data.length;) {
    const size = data[i + 3]
    if (!(size > 4 && i + size <= data.length)) throw Error('Invalid ink column')
    columns.push({ start: data[i], end: data[i + 1], x: data[i + 2] - left,
      events: data.subarray(i + 4, i + size) })
    i += size
  }
  return columns
}

// Times are half-millisecond deltas. A nonzero high byte denotes a pixel,
// with opacity in that byte and a signed 24-bit displacement in the rest.
function painter(canvas, columns) {
  const ctx = canvas.getContext('2d')
  const frame = ctx.createImageData(width, height)
  let column = 0, index = 0, position = 0, time = -1
  return ms => {
    let x0 = width, y0 = height, x1 = 0, y1 = 0
    while (column < columns.length) {
      const events = columns[column].events
      while (index < events.length) {
        const event = events[index]
        const alpha = event >>> 24
        if (!alpha) {
          if (time + event > ms * 2) break
          time += event
        } else {
          position += event << 8 >> 8
          const x = position % plateWidth - left
          const y = Math.floor(position / plateWidth)
          frame.data[4 * (y * width + x) + 3] = alpha
          x0 = Math.min(x0, x)
          y0 = Math.min(y0, y)
          x1 = Math.max(x1, x)
          y1 = Math.max(y1, y)
        }
        index++
      }
      if (index < events.length) break
      column++
      index = position = 0
      time = -1
    }
    if (x1 >= x0) ctx.putImageData(frame, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1)
  }
}

export function initInk(host) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const abort = new AbortController()
  let layer, columns, paint, elapsed = 0, previous, raf
  let visible = false, paused = false, started = false
  let scale, containerWidth, pan, lastX
  const active = () => visible && !paused && !document.hidden && !abort.signal.aborted

  function position() {
    let x = (containerWidth - width * scale) / 2
    if (pan) {
      // Follow column changes without shaking the view on individual strokes.
      let focus = columns[0].x
      for (const column of columns) {
        const u = (elapsed - column.start) / panMs + 0.5
        if (u <= 0) break
        focus = u >= 1 ? column.x : focus + (column.x - focus) * u * u * (3 - 2 * u)
      }
      x = Math.min(0, Math.max(2 * x, containerWidth / 2 - focus * scale))
    }
    if (layer.tagName === 'IMG') x -= left * scale
    if (x !== lastX) layer.style.transform = 'translateX(' + x + 'px)'
    lastX = x
  }

  function resize() {
    if (!layer) return
    containerWidth = host.clientWidth
    const h = host.clientHeight
    pan = containerWidth < h && !!columns
    scale = pan ? h * mobileHeight / height : Math.min(containerWidth / width, h / height)
    layer.style.width = (layer.tagName === 'IMG' ? plateWidth : width) * scale + 'px'
    layer.style.top = (h - height * scale) / 2 + 'px'
    lastX = undefined
    position()
  }

  function show(element) {
    layer?.remove()
    layer = element
    layer.style.cssText = 'position:absolute;left:0;max-width:none;height:auto;pointer-events:none'
    resize()
    host.append(layer)
  }

  function finish() {
    cancelAnimationFrame(raf)
    paint = columns = null
    started = true
    const image = new Image()
    image.alt = ''
    image.decoding = 'async'
    image.src = asset('scroll.png')
    show(image)
  }

  function tick(now) {
    if (!active() || !paint) return
    if (previous !== undefined) elapsed += Math.min(now - previous, 100) * speed
    previous = now
    paint(elapsed)
    if (pan) position()
    if (elapsed < columns.at(-1).end) raf = requestAnimationFrame(tick)
    else paint = null
  }

  async function start() {
    started = true
    if (reduced.matches || !window.DecompressionStream) return finish()
    try {
      const data = await readColumns(abort.signal)
      if (abort.signal.aborted || layer) return
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      columns = data
      paint = painter(canvas, columns)
      show(canvas)
      sync()
    } catch (error) {
      if (!abort.signal.aborted) finish()
    }
  }

  function sync() {
    cancelAnimationFrame(raf)
    previous = undefined
    if (!active()) return
    if (!started) start()
    else if (paint) raf = requestAnimationFrame(tick)
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  intersection.observe(host)
  const size = new ResizeObserver(resize)
  size.observe(host)
  document.addEventListener('visibilitychange', sync, { signal: abort.signal })
  reduced.addEventListener('change', () => {
    if (reduced.matches && started) finish()
  }, { signal: abort.signal })
  return {
    pause() { if (!paused) { paused = true; sync() } },
    resume() { if (paused) { paused = false; sync() } },
    destroy() {
      abort.abort()
      cancelAnimationFrame(raf)
      intersection.disconnect()
      size.disconnect()
      layer?.remove()
      layer = paint = columns = null
    }
  }
}
