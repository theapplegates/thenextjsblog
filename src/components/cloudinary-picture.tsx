import type { ReactEventHandler } from 'react'
import { ARTICLE_SIZES, getPhoto, imageUrl, sourceSet } from '@/lib/cloudinary-images'
import { cn } from '@/lib/utils'

interface PictureProps {
  src: string
  alt: string
  sizes?: string
  loading?: 'lazy' | 'eager'
  priority?: boolean
  className?: string
  pictureClassName?: string
  fill?: boolean
  onLoad?: ReactEventHandler<HTMLImageElement>
  onError?: ReactEventHandler<HTMLImageElement>
}

export function CloudinaryPicture({
  src,
  alt,
  sizes = ARTICLE_SIZES,
  loading = 'lazy',
  priority = false,
  className,
  pictureClassName,
  fill = false,
  onLoad,
  onError,
}: PictureProps) {
  const photo = getPhoto(src)
  if (!photo)
    throw new Error(`Missing Cloudinary image "${src}". Check the filename and run pnpm images.`)
  if (typeof alt !== 'string')
    throw new TypeError('CloudinaryPicture needs alt text. Use alt="" for a decorative image.')

  const width = photo.widths.at(-1) ?? photo.width
  const height = Math.max(1, Math.round(width * photo.height / photo.width))
  const fallback = photo.widths.findLast(w => w <= 896) ?? photo.widths[0]
  const lazy = !priority && loading === 'lazy'
  const hint = lazy ? `auto, ${sizes}` : sizes

  return (
    <picture className={cn(fill ? 'relative block size-full overflow-hidden' : 'responsive-picture', pictureClassName)}>
      <source type="image/jxl" sizes={hint} srcSet={sourceSet(photo, 'jxl')} />
      <source type="image/avif" sizes={hint} srcSet={sourceSet(photo, 'avif')} />
      <img
        src={imageUrl(photo, 'jpg', fallback)}
        srcSet={sourceSet(photo, 'jpg')}
        sizes={hint}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : loading}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={onLoad}
        onError={onError}
        className={cn(fill && 'absolute inset-0 size-full object-cover', className)}
      />
    </picture>
  )
}
