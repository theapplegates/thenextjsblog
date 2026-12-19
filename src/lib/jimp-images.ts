import images from '@/data/jimp-images.json'

export interface Photo {
  hash: string
  width: number
  height: number
  widths: number[]
  social?: string
}

const photos: Record<string, Photo> = images

export function getPhoto(src: string): Photo | undefined {
  const key = /^https?:\/\//i.test(src)
    ? src
    : src.split(/[?#]/)[0].replace(/^\/+/, '').replace(/^(?:public|src)\//, '')
  return Object.hasOwn(photos, key) ? photos[key] : undefined
}

export function sourceSet(photo: Photo, format: 'jxl' | 'avif' | 'webp') {
  return photo.widths.map(w => `/jimp/${photo.hash}-${w}.${format} ${w}w`).join(', ')
}

// The article loses 24px of padding on each side twice, then a 384px TOC at lg.
export const ARTICLE_SIZES = '(min-width: 1280px) 814px, (min-width: 1024px) 558px, (min-width: 768px) 670px, (min-width: 640px) 544px, calc(100vw - 6rem)'
