import images from '@/data/cloudinary-images.json'

export interface Photo {
  cloudName: string
  asset: string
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

type Format = 'jxl' | 'avif' | 'jpg'

export function imageUrl(photo: Photo, format: Format, width: number) {
  return `https://res.cloudinary.com/${photo.cloudName}/image/upload/c_limit,w_${width},q_auto,f_${format}/${photo.asset}`
}

export function sourceSet(photo: Photo, format: Format) {
  return photo.widths.map(w => `${imageUrl(photo, format, w)} ${w}w`).join(', ')
}

// The article loses 24px of padding on each side twice, then a 384px TOC at lg.
export const ARTICLE_SIZES = '(min-width: 1280px) 814px, (min-width: 1024px) 558px, (min-width: 768px) 670px, (min-width: 640px) 544px, calc(100vw - 6rem)'
