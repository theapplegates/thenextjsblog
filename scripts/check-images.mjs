import assert from 'node:assert/strict'
import images from '../src/data/cloudinary-images.json' with { type: 'json' }

assert.ok(Object.keys(images).length, 'Run pnpm images first')
for (const [key, photo] of Object.entries(images)) {
  assert.ok(photo.width > 0 && photo.height > 0, key)
  assert.match(photo.asset, /^v\d+\/thenextjsblog\/[\da-f]{64}$/, key)
  assert.ok(photo.cloudName && photo.widths.length, key)
  let previous = 0
  for (const width of photo.widths) {
    assert.ok(Number.isInteger(width) && width > previous && width <= Math.min(photo.width, 1920), key)
    previous = width
  }
}
console.info('Verified Cloudinary manifest dimensions, asset IDs and responsive widths.')
