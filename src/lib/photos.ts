import type { ImageMetadata } from 'astro'
import type { PhotoData, Photo, PolaroidVariant } from '~/types'

// Auto-import all images placed under src/assets/photos/<album>/.
const photoModules = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/**/*.{webp,jpg,jpeg,png}', { eager: true })

/**
 * Get a sorted list of photos by directory name under src/assets/photos/.
 * @param dir - Album directory name, e.g. '2026-10-01-trip'
 * @param alt - Image alt text
 * @param variants - Aspect variant per photo ('4x3' | '3x4' | '1x1' | '4x5')
 */
export function getPhotos(dir: string, alt: string, variants: PolaroidVariant[] = []): Photo[] {
  return Object.entries(photoModules)
    .filter(([path]) => path.includes(`/${dir}/`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, mod], index) => {
      const img = mod.default
      return {
        src: img,
        alt,
        width: img.width,
        height: img.height,
        variant: variants[index] || '4x3',
      }
    })
}

export const PhotosList: PhotoData[] = []
