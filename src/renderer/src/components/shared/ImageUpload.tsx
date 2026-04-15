import React, { useState } from 'react'
import { Camera, X, Star, GripVertical, Plus } from 'lucide-react'
import { WorkImage } from '../../types'
import { clsx } from 'clsx'

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ImageUploadLabels {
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
  workId?:        number
  images:         WorkImage[]
  onImagesChange: (images: WorkImage[]) => void
  onSelectFiles:  () => Promise<string[]>
  maxImages?:     number
  labels?:        ImageUploadLabels
  label?:         string   // legacy — ignored, use labels.mainPhoto
}

// ─── Default labels (Italian fallback) ───────────────────────────────────────
const DEFAULT_LABELS: ImageUploadLabels = {
  mainPhoto:        'Foto Principale *',
  additionalPhotos: 'Foto Aggiuntive',
  dragDrop:         'Trascina qui la foto principale o',
  browse:           'sfoglia',
  formats:          'JPG, PNG, WEBP · max 10 MB per foto',
  setMain:          'Imposta come principale',
  change:           'Cambia',
  remove:           'Rimuovi',
}

// ─── Component ────────────────────────────────────────────────────────────────
export const ImageUpload: React.FC<ImageUploadProps> = ({
  workId,
  images,
  onImagesChange,
  onSelectFiles,
  maxImages = 8,
  labels,
}) => {
  const [dragOver,  setDragOver]  = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOver2, setDragOver2] = useState<number | null>(null)

  // ── Resolve labels — merge prop labels over defaults ─────────────────────
  // This is the fix: L is always defined, falls back to DEFAULT_LABELS
  const L: ImageUploadLabels = { ...DEFAULT_LABELS, ...labels }

  // ── Derived state ─────────────────────────────────────────────────────────
  // Primary: explicitly marked image, or first image if none marked
  const primaryIdx   = images.findIndex(i => i.is_primary === 1)
  const effectivePrimaryIdx = primaryIdx >= 0 ? primaryIdx : (images.length > 0 ? 0 : -1)
  const primaryImage = effectivePrimaryIdx >= 0 ? images[effectivePrimaryIdx] : null

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Ensures exactly one image has is_primary = 1.
   * Assigns primary to the image matching primaryPath,
   * or to the first image if no path is given.
   */
  const normalizePrimary = (
    imgs:         WorkImage[],
    primaryPath?: string
  ): WorkImage[] => {
    if (imgs.length === 0) return imgs
    const targetPath = primaryPath ?? imgs[0].path
    return imgs.map(img => ({
      ...img,
      is_primary: img.path === targetPath ? 1 : 0,
    }))
  }

  /** Image src — handles local paths, data URLs, http URLs */
  const imgSrc = (img: WorkImage): string => {
    if (!img.path) return ''
    if (img.path.startsWith('data:') || img.path.startsWith('http')) {
      return img.path
    }
    return `file://${img.path}`
  }

  // ── Handlers ──────────────────────────────────────────────────────────────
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
      // Insert new image as primary, demote old primary to secondary
      const updated = normalizePrimary(
        [newImg, ...images.map(i => ({ ...i, is_primary: 0 as 0 | 1 }))],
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

    // Preserve existing primary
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
    const removedWasPrimary = images.find(i => i.path === pathToRemove)?.is_primary === 1
    if (removedWasPrimary) {
      onImagesChange(normalizePrimary(filtered, filtered[0].path))
    } else {
      onImagesChange(filtered.map((img, i) => ({ ...img, position: i })))
    }
  }

  const handleSetPrimary = (path: string) => {
    onImagesChange(normalizePrimary(images, path))
  }

  // ── Drag & drop reorder ────────────────────────────────────────────────────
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

    // Renumber positions, preserve primary marker
    onImagesChange(reordered.map((img, i) => ({ ...img, position: i })))
    setDragIndex(null)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOver2(null)
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">

      {/* ── Main Photo ──────────────────────────────────────────────────── */}
      <div>
        <p
          className="text-xs font-semibold tracking-wider uppercase mb-2"
          style={{ color: 'var(--text-muted)' }}
        >
          {L.mainPhoto}
        </p>

        {primaryImage ? (
          /* Main photo preview */
          <div
            className="relative group rounded-xl overflow-hidden border-2"
            style={{ borderColor: 'var(--accent)' }}
          >
            <img
              src={imgSrc(primaryImage)}
              alt="Main"
              className="w-full h-52 object-cover"
              style={{ imageOrientation: 'from-image' }}
            />

            {/* Hover overlay */}
            <div
              className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100
                         transition-opacity flex items-center justify-center gap-3"
            >
              <button
                onClick={handleSelectMain}
                className="text-xs px-3 py-1.5 rounded-lg font-medium text-white
                           transition-colors hover:opacity-90"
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
              <span
                className="flex items-center gap-1 text-white text-xs
                           px-2 py-0.5 rounded-lg font-medium"
                style={{ background: 'var(--accent)' }}
              >
                <Star className="w-3 h-3" />
                {/* Strip trailing " *" if present */}
                {L.mainPhoto.replace(/\s*\*$/, '')}
              </span>
            </div>
          </div>
        ) : (
          /* Drop zone — no image selected yet */
          <button
            onClick={handleSelectMain}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
              e.preventDefault()
              setDragOver(false)
              // File drag from OS: not handled here, only button click
            }}
            className={clsx(
              'w-full h-44 border-2 border-dashed rounded-xl',
              'flex flex-col items-center justify-center gap-3',
              'cursor-pointer transition-all duration-200 text-left'
            )}
            style={{
              borderColor: dragOver ? 'var(--accent)'        : 'var(--border-medium)',
              background:  dragOver ? 'var(--accent-subtle)' : 'var(--bg-tertiary)',
            }}
          >
            <Camera className="w-8 h-8" style={{ color: 'var(--text-muted)' }} />
            <div className="text-center">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {L.dragDrop}{' '}
                <span
                  className="underline"
                  style={{ color: 'var(--accent)' }}
                >
                  {L.browse}
                </span>
              </p>
              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-faint)' }}
              >
                {L.formats}
              </p>
            </div>
          </button>
        )}
      </div>

      {/* ── Additional Photos ────────────────────────────────────────────── */}
      <div>
        <p
          className="text-xs font-semibold tracking-wider uppercase mb-2"
          style={{ color: 'var(--text-muted)' }}
        >
          {L.additionalPhotos} (max {maxImages - 1})
        </p>

        <div className="grid grid-cols-4 gap-2">

          {/* All images in drag-reorder grid */}
          {images.map((img, globalIdx) => {
            const isPrimary =
              img.is_primary === 1 ||
              (effectivePrimaryIdx === globalIdx && primaryIdx < 0)

            const isDragging  = dragIndex  === globalIdx
            const isDragTarget = dragOver2 === globalIdx

            return (
              <div
                key={`${img.path}-${globalIdx}`}
                draggable
                onDragStart={e => handleDragStart(e, globalIdx)}
                onDragOver={e  => handleDragOver(e, globalIdx)}
                onDrop={e      => handleDrop(e, globalIdx)}
                onDragEnd={handleDragEnd}
                className={clsx(
                  'relative group aspect-square rounded-xl overflow-hidden cursor-grab',
                  'transition-all duration-200',
                  isDragging   && 'opacity-40 scale-95',
                  isDragTarget && 'scale-95',
                )}
                style={{
                  border:     isPrimary
                    ? '2px solid var(--accent)'
                    : '1px solid var(--border-subtle)',
                  background: 'var(--bg-tertiary)',
                  outline:    isDragTarget
                    ? '2px solid var(--accent)'
                    : 'none',
                }}
              >
                <img
                  src={imgSrc(img)}
                  alt={`Photo ${globalIdx + 1}`}
                  className="w-full h-full object-cover"
                  style={{ imageOrientation: 'from-image' }}
                  draggable={false}
                />

                {/* Hover overlay */}
                <div
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100
                             transition-opacity flex flex-col items-center justify-center gap-1.5"
                >
                  {/* Set as primary — only for non-primary images */}
                  {!isPrimary && (
                    <button
                      onClick={() => handleSetPrimary(img.path)}
                      className="flex items-center gap-1 text-white text-[10px]
                                 px-2 py-1 rounded-lg font-medium transition-colors
                                 hover:opacity-90"
                      style={{ background: 'var(--accent)' }}
                      title={L.setMain}
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}

                  {/* Remove */}
                  <button
                    onClick={() => handleRemove(img.path)}
                    className="flex items-center gap-1 text-white text-[10px]
                               px-2 py-1 rounded-lg font-medium
                               bg-red-700 hover:bg-red-600 transition-colors"
                    title={L.remove}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Primary star badge */}
                {isPrimary && (
                  <div className="absolute top-1 left-1">
                    <span
                      className="flex items-center justify-center
                                 w-5 h-5 rounded-full text-white"
                      style={{ background: 'var(--accent)' }}
                    >
                      <Star className="w-3 h-3" />
                    </span>
                  </div>
                )}

                {/* Drag handle hint */}
                <div
                  className="absolute bottom-1 right-1 opacity-0
                             group-hover:opacity-60 transition-opacity pointer-events-none"
                >
                  <GripVertical className="w-3 h-3 text-white" />
                </div>
              </div>
            )
          })}

          {/* Add more button */}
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
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = 'var(--accent)'
                el.style.background  = 'var(--accent-subtle)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = 'var(--border-medium)'
                el.style.background  = 'var(--bg-tertiary)'
              }}
              title={L.additionalPhotos}
            >
              <Plus
                className="w-5 h-5"
                style={{ color: 'var(--text-muted)' }}
              />
            </button>
          )}

        </div>
      </div>
    </div>
  )
}