import { createHash } from 'node:crypto'
import { glob, readFile, rename, writeFile } from 'node:fs/promises'
import process from 'node:process'
import { v2 as cloudinary } from 'cloudinary'

const manifest = 'src/data/cloudinary-images.json'
const previous = await readFile(manifest, 'utf8')
const cached = JSON.parse(previous)
const result = {}
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME
cloudinary.config({
  ...(cloudName && { cloud_name: cloudName }),
  ...(process.env.CLOUDINARY_API_KEY && { api_key: process.env.CLOUDINARY_API_KEY }),
  ...(process.env.CLOUDINARY_API_SECRET && { api_secret: process.env.CLOUDINARY_API_SECRET }),
  secure: true,
})
const account = cloudinary.config()

// Local copies of the external examples used in both translations and the About page.
const mirrors = {
  'https://octodex.github.com/images/minion.png': 'minion.png',
  'https://octodex.github.com/images/stormtroopocat.jpg': 'stormtroopocat.png',
  'https://octodex.github.com/images/dojocat.jpg': 'dojocat.jpg',
  'https://avatars.githubusercontent.com/u/12670482?v=4': 'profile.png',
}

async function render(key, file, maxWidth, social) {
  const bytes = await readFile(file)
  const digest = createHash('sha256').update(bytes).digest('hex')
  const signature = JSON.stringify([digest, maxWidth, social, 'jpg-qauto-20kb-v1'])
  const prev = cached[key]
  if (prev?.signature === signature && (!account.cloud_name || prev.cloudName === account.cloud_name))
    return prev
  if (!account.cloud_name || !account.api_key || !account.api_secret)
    throw new Error(`Cloudinary needs upload credentials for ${file}. See .env.example and run pnpm images.`)

  const upload = await cloudinary.uploader.upload(file, {
    public_id: `thenextjsblog/${digest}`,
    resource_type: 'image',
    overwrite: true,
    responsive_breakpoints: [{
      create_derived: false,
      format: 'jpg',
      transformation: 'q_auto',
      min_width: Math.min(200, maxWidth),
      max_width: maxWidth,
      bytes_step: 20000,
      max_images: 16,
    }],
  })
  const { width, height, version, public_id: publicId } = upload
  if (![width, height, version].every(n => Number.isSafeInteger(n) && n > 0) || !publicId)
    throw new Error(`Cloudinary returned incomplete image metadata for ${file}`)
  const cap = Math.min(width, maxWidth)
  const points = upload.responsive_breakpoints?.[0]?.breakpoints ?? []
  const widths = [...new Set(points.map(p => p.width).filter(w => Number.isSafeInteger(w) && w > 0 && w <= cap))].sort((a, b) => a - b)
  if (!widths.length) {
    if (width <= 200) widths.push(cap)
    else throw new Error(`Cloudinary returned no usable breakpoints for ${file}`)
  }
  const base = `https://res.cloudinary.com/${account.cloud_name}/image/upload`
  const asset = `v${version}/${publicId}`
  return {
    cloudName: account.cloud_name, signature, asset, width, height, widths,
    ...(social && width >= 1200 && height >= 630 && {
      social: `${base}/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/${asset}`,
    }),
  }
}

let posts = ''
for await (const path of glob('content/**/*.{md,mdx}'))
  posts += `${await readFile(path, 'utf8')}\n`

// Only publish photos referenced by posts. Upload changed originals one at a time.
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
  result[key] = await render(key, file, 1920, social)
}
for (const [key, file] of Object.entries(mirrors)) {
  const maxWidth = file === 'profile.png' ? 360 : 896
  result[key] = await render(key, `src/assets/mirrors/${file}`, maxWidth, false)
}


const json = `${JSON.stringify(result, null, 2)}\n`
if (json !== previous) {
  const temp = `${manifest}.${process.pid}.tmp`
  await writeFile(temp, json)
  await rename(temp, manifest)
}
console.info(`Cloudinary · ${Object.keys(result).length} images ready`)
