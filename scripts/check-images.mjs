import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createJimp } from '@jimp/core'
import avif from '@jimp/wasm-avif'
import jxl from '@jimp/wasm-jxl'
import webp from '@jimp/wasm-webp'
import { defaultFormats } from 'jimp'
import images from '../src/data/jimp-images.json' with { type: 'json' }

const Jimp = createJimp({ formats: [...defaultFormats, jxl, avif, webp] })
const checked = new Set()
async function verify(path, mime, width, height) {
  if (checked.has(path))
    return
  const image = await Jimp.fromBuffer(await readFile(`public${path}`))
  assert.deepEqual([image.mime, image.width, image.height], [mime, width, height], path)
  checked.add(path)
}

for (const [key, photo] of Object.entries(images)) {
  let last = 0
  for (const width of photo.widths) {
    assert.ok(width > last && width <= Math.min(photo.width, 1920), key)
    last = width
    const height = Math.max(1, Math.round(width * photo.height / photo.width))
    for (const format of ['jxl', 'avif', 'webp'])
      await verify(`/jimp/${photo.hash}-${width}.${format}`, `image/${format}`, width, height)
  }
  assert.ok(last > 0, key)
  if (photo.social)
    await verify(photo.social, 'image/jpeg', 1200, 630)
}
assert.ok(checked.size > 0)
console.info(`Verified formats and dimensions of ${checked.size} Jimp outputs.`)
