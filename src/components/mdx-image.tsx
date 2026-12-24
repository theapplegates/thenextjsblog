import { PostImage } from '@/components/post-image'
import { ARTICLE_SIZES } from '@/lib/cloudinary-images'
import { cn } from '@/lib/utils'

interface MDXImageProps {
  src?: string
  alt?: string
  title?: string
  className?: string
  width?: number
  height?: number
  srcSet?: string
  sizes?: string
  loading?: 'lazy' | 'eager'
  decoding?: 'async' | 'sync' | 'auto'
  fetchPriority?: 'high' | 'low' | 'auto'
}

export function MDXImage({
  src,
  alt = 'Image',
  title,
  className,
  width,
  height,
  srcSet,
  sizes,
  loading,
  decoding,
  fetchPriority,
}: MDXImageProps) {
  if (srcSet !== undefined) {
    return (
      // eslint-disable-next-line next/no-img-element -- Preserve an explicitly supplied responsive srcset.
      <img
        src={src}
        srcSet={srcSet}
        alt={alt}
        title={title}
        width={width}
        height={height}
        sizes={sizes}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        className={className}
      />
    )
  }

  return (
    <figure className="prose-img:m-0 text-center">
      <span className="relative block h-128 w-full overflow-hidden">
        <PostImage
          src={src}
          alt={alt}
          placeholder="No Image Available"
          sizes={sizes ?? ARTICLE_SIZES}
          className={cn('object-contain', className)}
        />
      </span>
      {title !== undefined && title !== '' && (
        <figcaption data-testid="mdx-image-title" className="line-clamp-3">
          {title}
        </figcaption>
      )}
    </figure>
  )
}
