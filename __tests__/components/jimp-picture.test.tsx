import { describe, expect, it } from 'vitest'
import { JimpPicture } from '@/components/jimp-picture'
import { MDXImage } from '@/components/mdx-image'
import { PostImage } from '@/components/post-image'
import images from '@/data/jimp-images.json'
import { getPhoto, sourceSet } from '@/lib/jimp-images'
import { getMetadata } from '@/lib/seo'
import { render, screen } from '@/tests/test-utils'

const laptop = '/thumbnails/laptop-ai-workspace.jpg'

describe('Jimp images', () => {
  it('uses the same local widths for JXL, AVIF and WebP', () => {
    render(<JimpPicture src={laptop} alt="Workspace" />)
    const image = screen.getByAltText('Workspace')
    const sources = Array.from(image.closest('picture')?.querySelectorAll('source') ?? [])
    expect(sources.map(source => source.type)).toEqual(['image/jxl', 'image/avif'])
    const entry = images['thumbnails/laptop-ai-workspace.jpg']
    expect(sources[0].srcset).toBe(sourceSet(entry, 'jxl'))
    expect(sources[1].srcset).toBe(sourceSet(entry, 'avif'))
    expect(image).toHaveAttribute('srcset', sourceSet(entry, 'webp'))
    expect(image.getAttribute('src')).toMatch(/^\/jimp\/[a-f0-9]+-896\.webp$/)
    expect(image.getAttribute('sizes')).toMatch(/^auto, /)
    expect(image).toHaveAttribute('loading', 'lazy')
  })

  it('prioritizes the article hero and respects its layout hint', () => {
    render(<PostImage src={laptop} alt="Laptop" priority sizes="894px" />)
    const image = screen.getByAltText('Laptop')
    expect(image).toHaveAttribute('loading', 'eager')
    expect(image).toHaveAttribute('fetchpriority', 'high')
    expect(image).toHaveAttribute('sizes', '894px')
    expect(image.closest('picture')).not.toBeNull()
  })

  it('preserves Markdown captions and mirrors external examples', () => {
    render(<MDXImage src="https://octodex.github.com/images/dojocat.jpg" alt="Dojocat" title="A caption" />)
    expect(screen.getByText('A caption')).toBeInTheDocument()
    expect(screen.getByAltText('Dojocat').getAttribute('src')).toMatch(/^\/jimp\//)
  })

  it('resolves author paths, queries and fragments without guessing remote names', () => {
    expect(getPhoto(`public${laptop}?v=2#view`)).toEqual(getPhoto(laptop))
    expect(getPhoto('src/assets/images/clay-banks-HCzMheZCyyQ-unsplash.jpg')).toBeDefined()
    expect(getPhoto(`https://example.com${laptop}`)).toBeUndefined()
    expect(getPhoto('error.jpg')).toBeUndefined()
    expect(getPhoto('constructor')).toBeUndefined()
  })

  it('caps each set at the source width and 1920 pixels', () => {
    for (const photo of Object.values(images)) {
      const sorted = [...new Set(photo.widths)].sort((a, b) => a - b)
      expect(photo.widths).toEqual(sorted)
      expect(sorted[0]).toBeGreaterThan(0)
      expect(sorted.at(-1)).toBeLessThanOrEqual(Math.min(photo.width, 1920))
    }
  })

  it('uses an absolute local JPEG for social cards', () => {
    const thumbnail = '/thumbnails/pen-writing-on-notebook.jpg'
    const meta = getMetadata({ thumbnail })
    const expected = [`https://thenextjsblog.paulapplegate.com${getPhoto(thumbnail)?.social}`]
    expect(meta.openGraph?.images).toEqual(expected)
    expect(meta.twitter?.images).toEqual(expected)
    expect(expected[0]).toMatch(/-share\.jpg$/)
  })
})
