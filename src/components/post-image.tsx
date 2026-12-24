'use client'

import { useEffect, useState } from 'react'
import { CloudinaryPicture } from '@/components/cloudinary-picture'
import { DotPattern } from '@/components/ui/dot-pattern'
import { getPhoto } from '@/lib/cloudinary-images'
import { cn } from '@/lib/utils'

const DEFAULT_SIZES
  = '(min-width: 1280px) 426px, (min-width: 1024px) 341px, (min-width: 768px) 359px, (min-width: 640px) 592px, calc(100vw - 3rem)'

export interface PostImageProps {
  src?: string
  alt: string
  placeholder?: string
  sizes?: string
  loading?: 'lazy' | 'eager'
  priority?: boolean
  hoverScale?: boolean
  className?: string
  pictureClassName?: string
}

export function PostImage({
  src,
  alt,
  placeholder,
  sizes = DEFAULT_SIZES,
  loading = 'lazy',
  priority = false,
  hoverScale = false,
  className,
  pictureClassName,
}: PostImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setError(false)
  }, [src])

  const imageSrc = src ?? ''
  const hasImage = imageSrc !== '' && !error
  const imageClassName = cn(
    'object-cover transition-transform duration-300',
    hoverScale && 'group-hover:scale-105',
    className,
  )

  return (
    <>
      {!loaded && (
        <>
          <DotPattern
            width={20}
            height={20}
            cx={1}
            cy={1}
            cr={1}
            className={cn(
              'fill-muted-foreground/20 transition-transform duration-300',
              hoverScale && 'group-hover:scale-105',
            )}
          />
          {placeholder !== undefined && placeholder !== '' && (
            <span className="text-muted-foreground absolute inset-0 flex items-center justify-center text-sm">
              {placeholder}
            </span>
          )}
        </>
      )}

      {hasImage && (getPhoto(imageSrc)
        ? (
            <CloudinaryPicture
              src={imageSrc}
              alt={alt}
              sizes={sizes}
              priority={priority}
              loading={loading}
              fill
              className={imageClassName}
              pictureClassName={pictureClassName}
              onLoad={() => setLoaded(true)}
              onError={() => setError(true)}
            />
          )
        : (
            // eslint-disable-next-line next/no-img-element -- External, SVG or intentionally broken MDX example.
            <img
              src={imageSrc}
              alt={alt}
              loading={priority ? 'eager' : loading}
              className={cn('absolute inset-0 size-full', imageClassName)}
              onLoad={() => setLoaded(true)}
              onError={() => setError(true)}
            />
          ))}
    </>
  )
}
