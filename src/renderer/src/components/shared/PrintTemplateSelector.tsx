import React, { useState } from 'react'
import { FileText, Layers, AlignJustify, X, Printer } from 'lucide-react'
import { PrintTemplate } from '../../utils/pdfTemplates'
import { useThemeStore } from '../../store/themeStore'
import { clsx } from 'clsx'

interface PrintTemplateSelectorProps {
  isOpen:   boolean
  onClose:  () => void
  onSelect: (template: PrintTemplate) => void
  loading?: boolean
}

const TEMPLATES: {
  id:       PrintTemplate
  label:    string
  desc:     string
  icon:     React.ReactNode
  preview:  React.ReactNode
}[] = [
  {
    id:    'classico',
    label: 'Classico',
    desc:  'Header scuro, immagine a sinistra, dati a destra. Formale e professionale.',
    icon:  <FileText className="w-5 h-5" />,
    preview: (
      <div className="w-full h-full flex flex-col">
        {/* header */}
        <div className="h-4 w-full rounded-t mb-2" style={{ background: '#1c1917' }} />
        <div className="flex gap-2 flex-1">
          {/* image placeholder */}
          <div className="w-14 flex-shrink-0 rounded" style={{ background: '#d6d0c8' }} />
          {/* data block */}
          <div className="flex-1 space-y-1.5 pt-1">
            <div className="h-3 w-4/5 rounded" style={{ background: '#d6d0c8' }} />
            <div className="h-2 w-2/5 rounded" style={{ background: '#c97d3a', opacity: 0.7 }} />
            <div className="h-1.5 w-full rounded mt-2" style={{ background: '#e8e4dc' }} />
            <div className="h-1.5 w-3/4 rounded" style={{ background: '#e8e4dc' }} />
            <div className="h-1.5 w-1/2 rounded" style={{ background: '#e8e4dc' }} />
          </div>
        </div>
        {/* body lines */}
        <div className="mt-2 space-y-1">
          <div className="h-1 w-full rounded" style={{ background: '#e8e4dc' }} />
          <div className="h-1 w-5/6 rounded" style={{ background: '#e8e4dc' }} />
          <div className="h-1 w-4/5 rounded" style={{ background: '#e8e4dc' }} />
        </div>
        {/* footer */}
        <div className="h-3 w-full rounded-b mt-auto" style={{ background: '#1c1917' }} />
      </div>
    ),
  },
  {
    id:    'moderno',
    label: 'Moderno',
    desc:  'Immagine hero full-width, banda accent, drop-cap, tag a pill. Elegante e contemporaneo.',
    icon:  <Layers className="w-5 h-5" />,
    preview: (
      <div className="w-full h-full flex flex-col">
        {/* hero image */}
        <div className="h-20 w-full rounded-t mb-0 relative overflow-hidden"
             style={{ background: '#d6d0c8' }}>
          <div className="absolute bottom-0 left-0 right-0 h-6"
               style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.5), transparent)' }} />
        </div>
        {/* accent strip */}
        <div className="h-1.5 w-full" style={{ background: '#c97d3a' }} />
        {/* body */}
        <div className="flex-1 p-1.5 space-y-1">
          <div className="h-1.5 w-1/4 rounded" style={{ background: '#c97d3a', opacity: 0.3 }} />
          <div className="h-3 w-3/4 rounded" style={{ background: '#292524' }} />
          <div className="h-2 w-1/3 rounded" style={{ background: '#c97d3a', opacity: 0.7 }} />
          <div className="flex gap-3 mt-1">
            {/* col1 */}
            <div className="flex-1 space-y-1">
              <div className="h-1 w-full rounded" style={{ background: '#e0d8cc' }} />
              <div className="h-1 w-3/4 rounded" style={{ background: '#e0d8cc' }} />
            </div>
            {/* col2 */}
            <div className="flex-1 space-y-1">
              <div className="h-1 w-full rounded" style={{ background: '#e0d8cc' }} />
              <div className="h-1 w-2/3 rounded" style={{ background: '#e0d8cc' }} />
            </div>
          </div>
          {/* dropcap + text */}
          <div className="flex gap-1 mt-1">
            <div className="w-4 h-5 rounded" style={{ background: '#c97d3a', opacity: 0.4 }} />
            <div className="flex-1 space-y-0.5">
              <div className="h-1 w-full rounded" style={{ background: '#e0d8cc' }} />
              <div className="h-1 w-5/6 rounded" style={{ background: '#e0d8cc' }} />
              <div className="h-1 w-4/5 rounded" style={{ background: '#e0d8cc' }} />
            </div>
          </div>
          {/* tags pills */}
          <div className="flex gap-1 mt-1">
            {[3, 4, 3].map((w, i) => (
              <div key={i} className="h-2.5 rounded-full"
                   style={{ width: `${w * 8}px`, background: '#c97d3a', opacity: 0.2 }} />
            ))}
          </div>
        </div>
        {/* footer */}
        <div className="h-2 w-full" style={{ background: '#c97d3a' }} />
        <div className="h-3 w-full rounded-b" style={{ background: '#fdf8f3' }} />
      </div>
    ),
  },
  {
    id:    'compatto',
    label: 'Compatto',
    desc:  'Scheda densa con griglia dati 2 colonne. Ideale per fiere e cataloghi fisici.',
    icon:  <AlignJustify className="w-5 h-5" />,
    preview: (
      <div className="w-full h-full flex flex-col"
           style={{ background: '#f5f3f0', borderRadius: '4px', padding: '3px' }}>
        {/* white card inner */}
        <div className="flex-1 flex flex-col"
             style={{ background: 'white', borderRadius: '3px', padding: '4px' }}>
          {/* compact header */}
          <div className="h-3.5 w-full rounded mb-2"
               style={{ background: '#1c1917' }} />
          {/* image + data row */}
          <div className="flex gap-2">
            <div className="w-14 h-14 flex-shrink-0 rounded"
                 style={{ background: '#d6d0c8' }} />
            <div className="flex-1 space-y-1">
              <div className="h-2.5 w-full rounded" style={{ background: '#292524' }} />
              <div className="h-2 w-1/3 rounded" style={{ background: '#c97d3a', opacity: 0.7 }} />
              {/* 2-col grid */}
              <div className="grid grid-cols-2 gap-1 mt-1">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="h-0.5 w-2/3 rounded" style={{ background: '#c0b8b0' }} />
                    <div className="h-1 w-full rounded" style={{ background: '#e0d8cc' }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* description */}
          <div className="mt-2 space-y-0.5">
            <div className="h-1 w-full rounded" style={{ background: '#e8e4dc' }} />
            <div className="h-1 w-5/6 rounded" style={{ background: '#e8e4dc' }} />
            <div className="h-1 w-4/5 rounded" style={{ background: '#e8e4dc' }} />
          </div>
          {/* tags row */}
          <div className="flex gap-1 mt-1.5">
            {[3, 4, 3, 5].map((w, i) => (
              <div key={i} className="h-1.5 rounded"
                   style={{ width: `${w * 5}px`, background: '#c97d3a', opacity: 0.25 }} />
            ))}
          </div>
        </div>
        {/* footer */}
        <div className="h-3 w-full rounded-b mt-0.5"
             style={{ background: '#1c1917' }} />
      </div>
    ),
  },
]

export const PrintTemplateSelector: React.FC<PrintTemplateSelectorProps> = ({
  isOpen,
  onClose,
  onSelect,
  loading = false,
}) => {
  const { resolved } = useThemeStore()
  const [selected, setSelected] = useState<PrintTemplate>('classico')
  const isDark = resolved === 'dark'

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ background: 'rgba(0,0,0,0.65)' }}
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        className="relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden"
        style={{
          background:   'var(--bg-secondary)',
          border:       '1px solid var(--border-subtle)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <Printer className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="text-base font-semibold"
                  style={{ color: 'var(--text-primary)' }}>
                Seleziona template di stampa
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Scegli il layout per il PDF scheda A4
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Template grid */}
        <div className="grid grid-cols-3 gap-4 p-6">
          {TEMPLATES.map(tpl => (
            <button
              key={tpl.id}
              onClick={() => setSelected(tpl.id)}
              className="flex flex-col rounded-xl border-2 overflow-hidden transition-all duration-200 text-left"
              style={{
                borderColor: selected === tpl.id
                  ? 'var(--accent)'
                  : 'var(--border-subtle)',
                background: selected === tpl.id
                  ? isDark ? 'rgba(201,125,58,0.08)' : 'rgba(201,125,58,0.05)'
                  : 'var(--bg-tertiary)',
                boxShadow: selected === tpl.id
                  ? '0 0 0 3px rgba(201,125,58,0.15)'
                  : 'none',
              }}
            >
              {/* Preview miniatura A4 */}
              <div
                className="w-full aspect-[210/297] p-2"
                style={{ background: 'var(--bg-primary)' }}
              >
                {tpl.preview}
              </div>

              {/* Info */}
              <div className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span style={{ color: selected === tpl.id ? 'var(--accent)' : 'var(--text-muted)' }}>
                    {tpl.icon}
                  </span>
                  <span
                    className="text-sm font-semibold"
                    style={{ color: selected === tpl.id ? 'var(--accent)' : 'var(--text-primary)' }}
                  >
                    {tpl.label}
                  </span>
                  {selected === tpl.id && (
                    <span className="ml-auto text-xs" style={{ color: 'var(--accent)' }}>✓</span>
                  )}
                </div>
                <p className="text-xs leading-relaxed"
                   style={{ color: 'var(--text-muted)' }}>
                  {tpl.desc}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Footer actions */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Template: <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
              {TEMPLATES.find(t => t.id === selected)?.label}
            </span>
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-xl transition-colors"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              Annulla
            </button>
            <button
              onClick={() => onSelect(selected)}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all"
              style={{
                background:   loading ? 'var(--border-medium)' : 'var(--accent)',
                cursor:       loading ? 'not-allowed' : 'pointer',
              }}
              onMouseEnter={e => {
                if (!loading) (e.currentTarget as HTMLElement).style.background = 'var(--accent-hover)'
              }}
              onMouseLeave={e => {
                if (!loading) (e.currentTarget as HTMLElement).style.background = 'var(--accent)'
              }}
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generazione...
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  Genera PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}