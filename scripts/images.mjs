import { createHash } from 'node:crypto'
import { glob, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import process from 'node:process'
import { createJimp } from '@jimp/core'
import avif from '@jimp/wasm-avif'
import jxl from '@jimp/wasm-jxl'
import webp from '@jimp/wasm-webp'
import { defaultFormats, defaultPlugins, ResizeStrategy } from 'jimp'
import pkg from '../package.json' with { type: 'json' }

const Jimp = createJimp({ plugins: defaultPlugins, formats: [...defaultFormats, jxl, avif, webp] })
const encoders = {
  jxl: { quality: 84, effort: 4 },
  avif: { quality: 60, speed: 9 },
  webp: { quality: 82 },
}
const widths = [320, 360, 400, 448, 512, 600, 640, 720, 816, 896, 1024, 1200, 1344, 1600, 1800, 1920]
const output = 'public/jimp'
const manifest = 'src/data/jimp-images.json'
const versions = Object.entries(pkg.devDependencies).filter(([name]) => name === 'jimp' || name.startsWith('@jimp/'))
const recipe = JSON.stringify({ encoders, versions, resize: ResizeStrategy.LANCZOS2, jpegQuality: 86 })
const previous = await readFile(manifest, 'utf8').catch(() => '{}')
const cached = JSON.parse(previous)
const keep = new Set()
const result = {}

// Local copies of the external examples used in both translations and the About page.
const mirrors = {
  'https://octodex.github.com/images/minion.png': 'minion.png',
  'https://octodex.github.com/images/stormtroopocat.jpg': 'stormtroopocat.png',
  'https://octodex.github.com/images/dojocat.jpg': 'dojocat.jpg',
  'https://avatars.githubusercontent.com/u/12670482?v=4': 'profile.png',
}

async function save(path, data) {
  const temp = `${path}.${process.pid}.tmp`
  await writeFile(temp, data)
  await rename(temp, path)
}

async function render(key, file, targets, social) {
  const bytes = await readFile(file)
  const hash = createHash('sha256').update(bytes).update(recipe).update(JSON.stringify([targets, social])).digest('hex').slice(0, 16)
  const prev = cached[key]
  if (prev?.hash === hash) {
    const names = prev.widths.flatMap(w => Object.keys(encoders).map(ext => `${hash}-${w}.${ext}`))
    if (prev.social)
      names.push(`${hash}-share.jpg`)
    const sizes = await Promise.all(names.map(name => stat(`${output}/${name}`).then(s => s.size).catch(() => 0)))
    if (sizes.every(size => size > 0)) {
      names.forEach(name => keep.add(name))
      return prev
    }
  }

  console.info(`Jimp · ${file}`)
  const image = await Jimp.fromBuffer(bytes, { 'image/jpeg': { maxMemoryUsageInMB: 1024 } })
  const { width, height } = image
  const candidates = [...new Set(targets.map(w => Math.min(w, width)))]
  const entry = { hash, width, height, widths: candidates }
  const largest = candidates.at(-1)
  if (width > largest)
    image.resize({ w: largest, mode: ResizeStrategy.LANCZOS2 })

  if (social && image.width >= 1200 && image.height >= 630) {
    const preview = image.clone().cover({ w: 1200, h: 630, mode: ResizeStrategy.LANCZOS2 })
    const name = `${hash}-share.jpg`
    await save(`${output}/${name}`, await preview.getBuffer('image/jpeg', { quality: 86 }))
    keep.add(name)
    entry.social = `/jimp/${name}`
  }

  for (const w of candidates) {
    const variant = w === largest
      ? image
      : image.clone().resize({
          w,
          h: Math.max(1, Math.round(w * height / width)),
          mode: ResizeStrategy.LANCZOS2,
        })
    for (const [ext, options] of Object.entries(encoders)) {
      const name = `${hash}-${w}.${ext}`
      await save(`${output}/${name}`, await variant.getBuffer(`image/${ext}`, options))
      keep.add(name)
    }
  }
  return entry
}

await mkdir(output, { recursive: true })
await mkdir('src/data', { recursive: true })
let posts = ''
for await (const path of glob('content/**/*.{md,mdx}'))
  posts += `${await readFile(path, 'utf8')}\n`

// Only publish photos referenced by posts. Decode one original at a time.
const inputs = []
for await (const file of glob(['public/thumbnails/**/*', 'public/images/**/*', 'src/assets/images/**/*'])) {
  if (/\.(?:jpe?g|png|webp|avif|jxl)$/i.test(file))
    inputs.push(file)
}
for (const file of inputs.sort()) {
  const key = file.replace(/^(public|src)\//, '')
  if (!posts.includes(key))
    continue
  const social = posts.split('\n').some(line => line.startsWith('thumbnail:') && line.includes(key))
  result[key] = await render(key, file, widths, social)
}
for (const [key, file] of Object.entries(mirrors)) {
  const targets = file === 'profile.png' ? [120, 240, 360] : [320, 400, 512, 640, 768, 896]
  result[key] = await render(key, `src/assets/mirrors/${file}`, targets, false)
}

const json = `${JSON.stringify(result, null, 2)}\n`
if (json !== previous)
  await save(manifest, json)
for (const name of await readdir(output)) {
  if (/^[a-f0-9]{16}-(?:\d+\.(?:webp|avif|jxl)|share\.jpg)$/.test(name) && !keep.has(name))
    await unlink(`${output}/${name}`)
}
console.info(`Jimp · ${Object.keys(result).length} images, ${keep.size} files ready`)
