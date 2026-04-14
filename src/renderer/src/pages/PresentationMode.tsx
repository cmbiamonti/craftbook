import React, { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Work } from '../types'
import { useAppStore }     from '../store/appStore'
import { useTranslations } from '../i18n'

interface PresentationModeProps {
  works:       Work[]
  onExit:      () => void
  autoPlay?:   boolean
  intervalMs?: number
}

export const PresentationMode: React.FC<PresentationModeProps> = ({
  works,
  onExit,
  autoPlay   = false,
  intervalMs = 5000,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [playing, setPlaying]           = useState(autoPlay)
  const { settings }                    = useAppStore()
  const lang = settings?.language || 'it'
  const t    = useTranslations(lang)

  // ── Localised strings ───────────────────────────────────────────────────
  const labels = {
    noWorks:    lang === 'it' ? 'Nessuna opera da presentare'            : 'No works to present',
    close:      lang === 'it' ? 'Chiudi'                                 : 'Close',
    pause:      lang === 'it' ? '⏸ Pausa'                               : '⏸ Pause',
    autoPlay:   lang === 'it' ? '▶ Auto'                                 : '▶ Auto',
    hint:       lang === 'it' ? '← → Naviga · ESC Esci · P Auto-play'   : '← → Navigate · ESC Exit · P Auto-play',
    // Field labels shown in the info grid
    category:   lang === 'it' ? 'Categoria'   : 'Category',
    technique:  lang === 'it' ? 'Tecnica'     : 'Technique',
    materials:  lang === 'it' ? 'Materiali'   : 'Materials',
    dimensions: lang === 'it' ? 'Dimensioni'  : 'Dimensions',
    condition:  lang === 'it' ? 'Condizione'  : 'Condition',
    edition:    lang === 'it' ? 'Edizione'    : 'Edition',
  }

  // ── Navigation helpers ──────────────────────────────────────────────────
  const goNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % works.length)
  }, [works.length])

  const goPrev = useCallback(() => {
    setCurrentIndex(prev => (prev - 1 + works.length) % works.length)
  }, [works.length])

  // ── Keyboard shortcuts ──────────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') goNext()
      if (e.key === 'ArrowLeft')                    goPrev()
      if (e.key === 'Escape')                       onExit()
      if (e.key === 'p' || e.key === 'P')           setPlaying(prev => !prev)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [goNext, goPrev, onExit])

  // ── Auto-play ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!playing) return
    const interval = setInterval(goNext, intervalMs)
    return () => clearInterval(interval)
  }, [playing, goNext, intervalMs])

  // ── Empty state ─────────────────────────────────────────────────────────
  if (works.length === 0) {
    return (
      <div className="fixed inset-0 bg-stone-950 flex items-center justify-center z-50">
        <div className="text-center">
          <p className="text-stone-400 text-lg">{labels.noWorks}</p>
          <button
            onClick={onExit}
            className="mt-4 text-craft-400 hover:text-craft-300 transition-colors"
          >
            {labels.close}
          </button>
        </div>
      </div>
    )
  }

  const work         = works[currentIndex]
  const primaryImage = work.images?.find(i => i.is_primary === 1) || work.images?.[0]

  // Build info grid — only rows with a value
  const dims = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)
  const infoRows: [string, string | undefined][] = [
    [labels.category,   work.category],
    [labels.technique,  work.technique],
    [labels.materials,  work.materials],
    [labels.dimensions, dims.length ? dims.join(' × ') + ' cm' : undefined],
    [labels.condition,  work.condition],
    [labels.edition,    work.edition_limited],
  ]

  return (
    <div className="fixed inset-0 bg-stone-950 z-50 flex flex-col">

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-8 py-4 bg-stone-900/80 backdrop-blur-sm border-b border-stone-800">
        {/* Progress dots */}
        <div className="flex items-center gap-3">
          <span className="text-stone-500 text-sm font-mono">
            {currentIndex + 1} / {works.length}
          </span>
          <div className="flex gap-1">
            {works.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                aria-label={`${lang === 'it' ? 'Opera' : 'Work'} ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentIndex
                    ? 'bg-craft-500 w-4'
                    : 'bg-stone-700 hover:bg-stone-600 w-1.5'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPlaying(prev => !prev)}
            className="text-xs text-stone-500 hover:text-stone-300 px-3 py-1.5
                       border border-stone-700 rounded-lg transition-colors"
          >
            {playing ? labels.pause : labels.autoPlay}
          </button>
          <button
            onClick={onExit}
            className="text-stone-500 hover:text-stone-300 p-1.5 rounded-lg
                       hover:bg-stone-800 transition-colors"
            aria-label={lang === 'it' ? 'Esci' : 'Exit'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">

        {/* Background blur */}
        {primaryImage && (
          <div
            className="absolute inset-0 opacity-10 blur-2xl scale-110"
            style={{
              backgroundImage:    `url(file://${primaryImage.path})`,
              backgroundSize:     'cover',
              backgroundPosition: 'center',
            }}
          />
        )}

        <div className="relative z-10 flex gap-12 items-center max-w-6xl w-full px-12">

          {/* Image */}
          <div className="flex-shrink-0">
            {primaryImage ? (
              <img
                src={`file://${primaryImage.path}`}
                alt={work.title}
                className="max-h-[65vh] max-w-[45vw] object-contain rounded-2xl shadow-2xl border border-stone-800"
              />
            ) : (
              <div className="w-96 h-96 bg-stone-900 rounded-2xl border border-stone-800
                              flex items-center justify-center text-8xl">
                🏺
              </div>
            )}
          </div>

          {/* Info panel */}
          <div className="flex-1 min-w-0">
            {/* SKU */}
            {work.sku && (
              <p className="text-stone-500 font-mono text-sm mb-2">{work.sku}</p>
            )}

            {/* Title */}
            <h1 className="text-5xl font-serif font-bold text-stone-100 leading-tight mb-4">
              {work.title}
            </h1>

            {/* Price */}
            {work.price != null && (
              <p className="text-3xl font-bold text-craft-400 mb-4">
                {work.currency} {work.price.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB')}
              </p>
            )}

            {/* Availability badge */}
            {work.availability && (
              <span className="inline-block px-4 py-1.5 bg-craft-800/60 text-craft-300
                               border border-craft-600/40 rounded-xl text-sm font-medium mb-6">
                {work.availability}
              </span>
            )}

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 mb-6">
              {infoRows
                .filter(([, v]) => !!v)
                .map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-stone-500 uppercase tracking-wider">{label}</p>
                    <p className="text-stone-200 text-sm mt-0.5">{value}</p>
                  </div>
                ))
              }
            </div>

            {/* Description */}
            {work.narrative_description && (
              <p className="text-stone-400 text-base leading-relaxed line-clamp-3 mb-4">
                {work.narrative_description}
              </p>
            )}

            {/* Tags */}
            {work.tags && work.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {work.tags.map(tag => (
                  <span
                    key={tag}
                    className="text-xs text-stone-500 bg-stone-800 px-2.5 py-1 rounded-lg"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Artisan signature */}
            {settings?.profile?.name && (
              <div className="mt-8 pt-6 border-t border-stone-800">
                <p className="text-stone-500 text-sm">{settings.profile.name}</p>
                {settings.profile.signature_text && (
                  <p className="text-stone-600 text-xs mt-1 italic">
                    "{settings.profile.signature_text}"
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Navigation arrows ──────────────────────────────────────────── */}
        <button
          onClick={goPrev}
          aria-label={lang === 'it' ? 'Opera precedente' : 'Previous work'}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-stone-800/80
                     hover:bg-stone-700 rounded-2xl text-stone-300 hover:text-stone-100
                     transition-all border border-stone-700 backdrop-blur-sm"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={goNext}
          aria-label={lang === 'it' ? 'Opera successiva' : 'Next work'}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-stone-800/80
                     hover:bg-stone-700 rounded-2xl text-stone-300 hover:text-stone-100
                     transition-all border border-stone-700 backdrop-blur-sm"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* ── Bottom gallery thumbnails ─────────────────────────────────────── */}
      {work.images && work.images.length > 1 && (
        <div className="flex gap-2 justify-center px-8 py-3 bg-stone-900/60 backdrop-blur-sm border-t border-stone-800">
          {work.images.map((img, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(
                works.findIndex(w => w.images?.some(wi => wi.path === img.path))
              )}
              className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                img.is_primary
                  ? 'border-craft-500'
                  : 'border-stone-700 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={`file://${img.path}`}
                alt=""
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* ── Keyboard hint ──────────────────────────────────────────────────── */}
      <div className="absolute bottom-20 right-6 text-xs text-stone-700 select-none">
        {labels.hint}
      </div>

    </div>
  )
}