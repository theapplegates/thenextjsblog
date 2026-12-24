import { describe, expect, it, vi } from 'vitest'
import { CloudinaryPicture } from '@/components/cloudinary-picture'
import { MDXImage } from '@/components/mdx-image'
import { PostImage } from '@/components/post-image'
import { getPhoto, sourceSet } from '@/lib/cloudinary-images'
import { getMetadata } from '@/lib/seo'
import { render, screen } from '@/tests/test-utils'

vi.mock('@/data/cloudinary-images.json', () => {
  const entry = { asset: 'v1/thenextjsblog/test', cloudName: 'demo', width: 1200, height: 800, widths: [320, 896, 1200], social: 'https://res.cloudinary.com/demo/image/upload/c_fill,w_1200,h_630,f_jpg/v1/thenextjsblog/test' }
  return { default: Object.fromEntries([
    'thumbnails/laptop-ai-workspace.jpg', 'thumbnails/pen-writing-on-notebook.jpg',
    'assets/images/clay-banks-HCzMheZCyyQ-unsplash.jpg', 'https://octodex.github.com/images/dojocat.jpg',
  ].map(key => [key, entry])) }
})

const laptop = '/thumbnails/laptop-ai-workspace.jpg'

describe('Cloudinary images', () => {
  it('uses the same Cloudinary widths for JXL, AVIF and JPEG', () => {
    render(<CloudinaryPicture src={laptop} alt="Workspace" />)
    const image = screen.getByAltText('Workspace')
    const sources = Array.from(image.closest('picture')?.querySelectorAll('source') ?? [])
    expect(sources.map(source => source.type)).toEqual(['image/jxl', 'image/avif'])
    const entry = getPhoto(laptop)!
    expect(sources[0].srcset).toBe(sourceSet(entry, 'jxl'))
    expect(sources[1].srcset).toBe(sourceSet(entry, 'avif'))
    expect(image).toHaveAttribute('srcset', sourceSet(entry, 'jpg'))
    expect(image.getAttribute('src')).toMatch(/w_896,q_auto,f_jpg\//)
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
    expect(screen.getByAltText('Dojocat').getAttribute('src')).toMatch(/^https:\/\/res\.cloudinary\.com\//)
  })

  it('resolves author paths, queries and fragments without guessing remote names', () => {
    expect(getPhoto(`public${laptop}?v=2#view`)).toEqual(getPhoto(laptop))
    expect(getPhoto('src/assets/images/clay-banks-HCzMheZCyyQ-unsplash.jpg')).toBeDefined()
    expect(getPhoto(`https://example.com${laptop}`)).toBeUndefined()
    expect(getPhoto('error.jpg')).toBeUndefined()
    expect(getPhoto('constructor')).toBeUndefined()
  })

  it('uses a Cloudinary JPEG for social cards', () => {
    const thumbnail = '/thumbnails/pen-writing-on-notebook.jpg'
    const meta = getMetadata({ thumbnail })
    const expected = [getPhoto(thumbnail)?.social]
    expect(meta.openGraph?.images).toEqual(expected)
    expect(meta.twitter?.images).toEqual(expected)
    expect(expected[0]).toMatch(/f_jpg\//)
  })
})
