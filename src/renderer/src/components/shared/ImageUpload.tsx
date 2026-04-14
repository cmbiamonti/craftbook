import React, { useState, useRef } from 'react'
import { Camera, X, Star, GripVertical, Plus, Check } from 'lucide-react'
import { WorkImage } from '../../types'
import { clsx } from 'clsx'

interface ImageUploadLabels {
  mainPhoto:        string
  additionalPhotos: string
  dragDrop:         string
  browse:           string
  formats:          string
  setMain:          string
  change:           string
  remove:           string
}

interface ImageUploadProps {
  workId?:          number
  images:           WorkImage[]
  onImagesChange:   (images: WorkImage[]) => void
  onSelectFiles:    () => Promise<string[]>
  maxImages?:       number
  labels?:          Partial<ImageUploadLabels>
}

const DEFAULT_LABELS: ImageUploadLabels = {
  mainPhoto:        'Foto Principale *',
  additionalPhotos: 'Foto Aggiuntive',
  dragDrop:         'Seleziona la foto principale -',
  browse:           'sfoglia',
  formats:          'JPG, PNG, WEBP · max 10 MB',
  setMain:          'Imposta come principale',
  change:           'Cambia',
  remove:           'Rimuovi',
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  workId,
  images,
  onImagesChange,
  onSelectFiles,
  maxImages = 8,
  labels: labelsProp = {},
}) => {
  const L           = { ...DEFAULT_LABELS, ...labelsProp }
  const [dragOver,  setDragOver]  = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOver2, setDragOver2] = useState<number | null>(null)

  // ── Derived ───────────────────────────────────────────────────────────────
  // Primary is the one explicitly marked, or first image if none marked
  const primaryIdx   = images.findIndex(i => i.is_primary === 1)
  const primaryImage = primaryIdx >= 0 ? images[primaryIdx] : images[0] ?? null
  const otherImages  = images.filter((_, i) =>
    i !== (primaryIdx >= 0 ? primaryIdx : 0)
  )

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Ensures exactly one image has is_primary=1.
   * If primaryPath is given, that image becomes primary.
   * Otherwise the first image becomes primary.
   */
  const normalizePrimary = (
    imgs:        WorkImage[],
    primaryPath?: string
  ): WorkImage[] => {
    if (imgs.length === 0) return imgs

    const targetPath = primaryPath ?? imgs[0].path

    return imgs.map(img => ({
      ...img,
      is_primary: img.path === targetPath ? 1 : 0,
    }))
  }

  const handleSelectMain = async () => {
    const files = await onSelectFiles()
    if (!files.length) return

    const newImg: WorkImage = {
      work_id:    workId ?? 0,
      path:       files[0],
      is_primary: 1,
      position:   0,
      caption:    '',
    }

    if (images.length === 0) {
      onImagesChange([newImg])
    } else {
      // Replace existing primary: keep old primary as secondary,
      // insert new image at position 0
      const updated = normalizePrimary(
        [newImg, ...images],
        files[0]
      )
      onImagesChange(updated.map((img, i) => ({ ...img, position: i })))
    }
  }

  const handleSelectAdditional = async () => {
    const remaining = maxImages - images.length
    if (remaining <= 0) return

    const files = await onSelectFiles()
    if (!files.length) return

    const newImgs: WorkImage[] = files.slice(0, remaining).map((p, i) => ({
      work_id:    workId ?? 0,
      path:       p,
      is_primary: 0,
      position:   images.length + i,
      caption:    '',
    }))

    // Ensure primary is preserved
    const merged = normalizePrimary(
      [...images, ...newImgs],
      primaryImage?.path
    )
    onImagesChange(merged)
  }

  const handleRemove = (pathToRemove: string) => {
    const filtered = images.filter(i => i.path !== pathToRemove)
    if (filtered.length === 0) {
      onImagesChange([])
      return
    }

    // If we removed the primary, assign primary to first remaining
    const hadPrimary = images.find(i => i.path === pathToRemove)?.is_primary === 1
    if (hadPrimary) {
      onImagesChange(normalizePrimary(filtered, filtered[0].path))
    } else {
      onImagesChange(filtered.map((img, i) => ({ ...img, position: i })))
    }
  }

  const handleSetPrimary = (path: string) => {
    onImagesChange(normalizePrimary(images, path))
  }

  // ── Drag & drop reorder ───────────────────────────────────────────────────
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    setDragOver2(index)
  }

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    setDragOver2(null)

    if (dragIndex === null || dragIndex === dropIndex) return

    const reordered = [...images]
    const [moved]   = reordered.splice(dragIndex, 1)
    reordered.splice(dropIndex, 0, moved)

    // Renumber positions but preserve primary marker
    const withPositions = reordered.map((img, i) => ({ ...img, position: i }))
    onImagesChange(withPositions)
    setDragIndex(null)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOver2(null)
  }

  // ── Image src helper — handles both local paths and data URLs ─────────────
  const imgSrc = (img: WorkImage): string => {
    if (!img.path) return ''
    // Already a data URL or http URL
    if (img.path.startsWith('data:') || img.path.startsWith('http')) {
      return img.path
    }
    // Local file path
    return `file://${img.path}`
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">

      {/* Main Photo */}
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase mb-2"
           style={{ color: 'var(--text-muted)' }}>
          {L.mainPhoto}
        </p>

        {primaryImage ? (
          <div
            className="relative group rounded-xl overflow-hidden border-2"
            style={{ borderColor: 'var(--accent)' }}
          >
            <img
              src={imgSrc(primaryImage)}
              alt="Main"
              className="w-full h-52 object-cover"
              style={{ imageOrientation: 'from-image' }}  // ← CSS EXIF fix
            />

            {/* Overlay */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100
                            transition-opacity flex items-center justify-center gap-3">
              <button
                onClick={handleSelectMain}
                className="text-xs px-3 py-1.5 rounded-lg font-medium text-white transition-colors"
                style={{ background: 'var(--bg-secondary)' }}
              >
                {L.change}
              </button>
              <button
                onClick={() => handleRemove(primaryImage.path)}
                className="text-xs px-3 py-1.5 rounded-lg font-medium text-white
                           bg-red-700 hover:bg-red-600 transition-colors"
              >
                {L.remove}
              </button>
            </div>

            {/* Primary badge */}
            <div className="absolute top-2 left-2">
              <span className="flex items-center gap-1 text-white text-xs px-2 py-0.5 rounded-lg font-medium"
                    style={{ background: 'var(--accent)' }}>
                <Star className="w-3 h-3" />
                {L.mainPhoto.replace(' *', '')}
              </span>
            </div>
          </div>
        ) : (
          /* Drop zone */
          <button
            onClick={handleSelectMain}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
              e.preventDefault()
              setDragOver(false)
              // Handle file drop from OS
            }}
            className={clsx(
              'w-full h-44 border-2 border-dashed rounded-xl',
              'flex flex-col items-center justify-center gap-3',
              'cursor-pointer transition-all duration-200'
            )}
            style={{
              borderColor: dragOver ? 'var(--accent)' : 'var(--border-medium)',
              background:  dragOver ? 'var(--accent-subtle)' : 'var(--bg-tertiary)',
            }}
          >
            <Camera className="w-8 h-8" style={{ color: 'var(--text-muted)' }} />
            <div className="text-center">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {L.dragDrop}{' '}
                <span className="underline" style={{ color: 'var(--accent)' }}>
                  {L.browse}
                </span>
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>
                {L.formats}
              </p>
            </div>
          </button>
        )}
      </div>

      {/* Additional photos */}
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase mb-2"
           style={{ color: 'var(--text-muted)' }}>
          {L.additionalPhotos} (max {maxImages - 1})
        </p>

        <div className="grid grid-cols-4 gap-2">
          {/* Show all images except primary in drag-reorder grid */}
          {images.map((img, globalIdx) => {
            const isPrimary = img.is_primary === 1 ||
              (primaryIdx < 0 && globalIdx === 0)

            return (
              <div
                key={img.path + globalIdx}
                draggable
                onDragStart={e => handleDragStart(e, globalIdx)}
                onDragOver={e  => handleDragOver(e, globalIdx)}
                onDrop={e      => handleDrop(e, globalIdx)}
                onDragEnd={handleDragEnd}
                className={clsx(
                  'relative group aspect-square rounded-xl overflow-hidden cursor-grab',
                  'transition-all duration-200',
                  dragOver2 === globalIdx && 'ring-2 scale-95',
                  dragIndex === globalIdx && 'opacity-40',
                )}
                style={{
                  border:    isPrimary
                    ? '2px solid var(--accent)'
                    : '1px solid var(--border-subtle)',
                  background: 'var(--bg-tertiary)',
                  // @ts-ignore
                  ringColor: 'var(--accent)',
                }}
              >
                <img
                  src={imgSrc(img)}
                  alt={`Photo ${globalIdx + 1}`}
                  className="w-full h-full object-cover"
                  style={{ imageOrientation: 'from-image' }}  // ← CSS EXIF fix
                  draggable={false}
                />

                {/* Overlay buttons */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100
                                transition-opacity flex flex-col items-center justify-center gap-1.5">
                  {!isPrimary && (
                    <button
                      onClick={() => handleSetPrimary(img.path)}
                      className="flex items-center gap-1 text-white text-[10px] px-2 py-1
                                 rounded-lg font-medium transition-colors"
                      style={{ background: 'var(--accent)' }}
                      title={L.setMain}
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    onClick={() => handleRemove(img.path)}
                    className="flex items-center gap-1 text-white text-[10px] px-2 py-1
                               rounded-lg font-medium bg-red-700 hover:bg-red-600 transition-colors"
                    title={L.remove}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Primary indicator */}
                {isPrimary && (
                  <div className="absolute top-1 left-1">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full text-white"
                          style={{ background: 'var(--accent)' }}>
                      <Star className="w-3 h-3" />
                    </span>
                  </div>
                )}

                {/* Drag handle */}
                <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-60 transition-opacity">
                  <GripVertical className="w-3 h-3 text-white" />
                </div>
              </div>
            )
          })}

          {/* Add button */}
          {images.length < maxImages && (
            <button
              onClick={handleSelectAdditional}
              className="aspect-square rounded-xl border-2 border-dashed
                         flex items-center justify-center transition-all duration-200"
              style={{
                borderColor: 'var(--border-medium)',
                background:  'var(--bg-tertiary)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)'
                ;(e.currentTarget as HTMLElement).style.background  = 'var(--accent-subtle)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-medium)'
                ;(e.currentTarget as HTMLElement).style.background  = 'var(--bg-tertiary)'
              }}
            >
              <Plus className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}