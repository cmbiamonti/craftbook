import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Package } from 'lucide-react'
import { Work } from '../../types'

interface WorkCardProps { work: Work }

export const WorkCard: React.FC<WorkCardProps> = ({ work }) => {
  const navigate = useNavigate()

  const availColor = () => {
    const a = work.availability || ''
    if (a.includes('unico') || a.includes('kind'))  return { bg: 'var(--accent-subtle)',  color: 'var(--accent)',  border: 'var(--accent)' }
    if (a.includes('Venduto') || a.includes('Sold')) return { bg: 'rgba(239,68,68,0.12)', color: '#ef4444',        border: '#ef4444' }
    return { bg: 'rgba(16,185,129,0.12)', color: '#10b981', border: '#10b981' }
  }

  const avail = availColor()

  return (
    <div
      onClick={() => navigate(`/works/${work.id}`)}
      className="group rounded-2xl overflow-hidden cursor-pointer transition-all duration-300"
      style={{
        background:  'var(--bg-card)',
        border:      '1px solid var(--border-subtle)',
        boxShadow:   'var(--shadow-sm)',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement
        el.style.borderColor = 'var(--accent)'
        el.style.boxShadow   = 'var(--shadow-md)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement
        el.style.borderColor = 'var(--border-subtle)'
        el.style.boxShadow   = 'var(--shadow-sm)'
      }}
    >
      {/* Image */}
      <div
        className="aspect-square relative overflow-hidden"
        style={{ background: 'var(--bg-tertiary)' }}
      >
        {work.primary_image ? (
          <img
            src={`file://${work.primary_image}`}
            alt={work.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            style={{ imageOrientation: 'from-image' }}  // ← CSS EXIF fix per le card
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 text-stone-600" />
          </div>
        )}

        {/* Availability badge on hover */}
        {work.availability && (
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-lg"
              style={{
                background:  avail.bg,
                color:       avail.color,
                border:      `1px solid ${avail.border}`,
              }}
            >
              {work.availability}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <p
          className="text-[10px] font-mono mb-0.5"
          style={{ color: 'var(--text-muted)' }}
        >
          {work.sku}
        </p>
        <h3
          className="font-semibold text-sm leading-tight line-clamp-2 mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          {work.title}
        </h3>

        <div
          className="flex items-center gap-1.5 text-xs mb-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>{work.category}</span>
          {work.technique && (
            <>
              <span style={{ color: 'var(--border-medium)' }}>·</span>
              <span>{work.technique}</span>
            </>
          )}
        </div>

        {work.price != null && (
          <p className="font-semibold text-sm" style={{ color: 'var(--accent)' }}>
            {work.currency || '€'} {work.price.toLocaleString('it-IT')}
          </p>
        )}
      </div>
    </div>
  )
}

/* Add Work placeholder card */
export const AddWorkCard: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div
      onClick={() => navigate('/works/new')}
      className="group rounded-2xl aspect-square cursor-pointer
                 flex items-center justify-center transition-all duration-300"
      style={{
        border:     '2px dashed var(--border-subtle)',
        background: 'transparent',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement
        el.style.borderColor = 'var(--accent)'
        el.style.background  = 'var(--accent-subtle)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement
        el.style.borderColor = 'var(--border-subtle)'
        el.style.background  = 'transparent'
      }}
    >
      <div
        className="flex flex-col items-center gap-2 transition-colors"
        style={{ color: 'var(--text-muted)' }}
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: 'var(--bg-tertiary)' }}
        >
          <span className="text-2xl font-light" style={{ color: 'var(--accent)' }}>+</span>
        </div>
        <span className="text-xs font-medium">Nuova opera</span>
      </div>
    </div>
  )
}