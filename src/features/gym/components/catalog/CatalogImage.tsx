import { useState, type ComponentProps, type ReactNode } from 'react'
import { catalogImageSrc } from '../../api/catalogApi'

interface CatalogImageProps extends Omit<ComponentProps<'img'>, 'src'> {
  /** URL path from the API; null when the entry has no such image. */
  path: string | null | undefined
  /** Shown instead of a broken icon when there is no image or it cannot be loaded. */
  fallback: ReactNode
}

export function CatalogImage({ path, fallback, alt, ...props }: CatalogImageProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  if (!path || path === failedPath) return <>{fallback}</>
  return <img src={catalogImageSrc(path)} alt={alt} decoding="async" onError={() => setFailedPath(path)} {...props} />
}
