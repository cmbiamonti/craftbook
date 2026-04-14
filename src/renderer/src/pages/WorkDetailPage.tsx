import React, { useEffect, useState } from 'react'
import { useParams, useNavigate }     from 'react-router-dom'
import { ArrowLeft }                  from 'lucide-react'
import { Work }                       from '../types'
import { WorkDetailView }             from '../components/works/WorkDetail'
import { Modal, ConfirmModal }        from '../components/shared/Modal'
import { useAppStore }                from '../store/appStore'
import { useTranslations }            from '../i18n'
import {
  exportWorkPDF,
  exportWorkPDFWithTemplate,
  type PrintTemplate,
}                                     from '../utils/pdfExport'
import toast                          from 'react-hot-toast'
import QRCode                         from 'qrcode'

export const WorkDetailPage: React.FC = () => {
  const { id }       = useParams<{ id: string }>()
  const navigate     = useNavigate()
  const { settings } = useAppStore()
  const lang         = settings?.language || 'it'
  const t            = useTranslations(lang)

  const [work,                setWork]                = useState<Work | null>(null)
  const [loading,             setLoading]             = useState(true)
  const [showDeleteModal,     setShowDeleteModal]     = useState(false)
  const [showQRModal,         setShowQRModal]         = useState(false)
  const [showTemplateSelector,setShowTemplateSelector]= useState(false)
  const [qrDataUrl,           setQRDataUrl]           = useState('')
  const [pdfLoading,          setPdfLoading]          = useState(false)

  // ── Load work ──────────────────────────────────────────────────────────
  useEffect(() => {
    loadWork()
  }, [id])

  const loadWork = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await window.craftbook.works.getById(parseInt(id))
      setWork(data as Work)
    } catch (err) {
      console.error('[WorkDetail] Load error:', err)
    } finally {
      setLoading(false)
    }
  }

  // ── Handlers ───────────────────────────────────────────────────────────

  /** Delete work + images from disk */
  const handleDelete = async () => {
    if (!work?.id) return
    try {
      await window.craftbook.works.delete(work.id)
      toast.success(lang === 'it' ? 'Opera eliminata' : 'Work deleted')
      navigate('/archive')
    } catch (err) {
      console.error('[WorkDetail] Delete error:', err)
      toast.error(lang === 'it' ? 'Errore eliminazione' : 'Delete error')
    }
  }

  /**
   * Direct PDF export (bypasses template selector).
   * Used by the "Print" button in the header.
   */
  const handlePrint = async () => {
    if (!work) return
    setPdfLoading(true)
    try {
      // exportWorkPDF accepts (work, profile, lang)
      await exportWorkPDF(work, settings?.profile, lang)
      toast.success(lang === 'it' ? 'PDF generato' : 'PDF generated')
    } catch (err) {
      console.error('[PDF] Generation error:', err)
      toast.error(lang === 'it' ? 'Errore generazione PDF' : 'PDF generation error')
    } finally {
      setPdfLoading(false)
    }
  }

  /**
   * Opens the template selector (if PrintTemplateSelector component exists).
   * Used by the export/download button.
   */
  const handleExportPDF = () => {
    if (!work) return
    // If template selector is available, show it;
    // otherwise fall back to direct export
    if (typeof exportWorkPDFWithTemplate === 'function') {
      setShowTemplateSelector(true)
    } else {
      handlePrint()
    }
  }

  /**
   * Called by PrintTemplateSelector when the user confirms a template.
   */
  const handleTemplateSelect = async (template: PrintTemplate) => {
    if (!work) return
    setPdfLoading(true)
    try {
      await exportWorkPDFWithTemplate(work, settings?.profile, template, lang)
      setShowTemplateSelector(false)
      const name = template.charAt(0).toUpperCase() + template.slice(1)
      toast.success(
        lang === 'it'
          ? `PDF "${name}" generato`
          : `PDF "${name}" generated`
      )
    } catch (err) {
      console.error('[PDF] Template generation error:', err)
      toast.error(
        lang === 'it'
          ? 'Errore nella generazione del PDF'
          : 'PDF generation error'
      )
    } finally {
      setPdfLoading(false)
    }
  }

  /** Generate and show QR code modal */
  const handleShowQR = async () => {
    if (!work?.id) return
    try {
      const dataUrl = await QRCode.toDataURL(
        `craftbook://work/${work.id}`,
        {
          width:  200,
          margin: 2,
          color:  { dark: '#1c1917', light: '#fdf8f3' },
        }
      )
      setQRDataUrl(dataUrl)
      setShowQRModal(true)
    } catch (err) {
      console.error('[QR] Generation error:', err)
      toast.error(
        lang === 'it' ? 'Errore generazione QR code' : 'QR code generation error'
      )
    }
  }

  // ── Loading state ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2"
             style={{ borderColor: 'var(--accent)' }} />
      </div>
    )
  }

  if (!work) {
    return (
      <div className="p-6 text-center">
        <p style={{ color: 'var(--text-muted)' }}>
          {lang === 'it' ? 'Opera non trovata' : 'Work not found'}
        </p>
        <button
          onClick={() => navigate('/archive')}
          className="mt-4 transition-colors"
          style={{ color: 'var(--accent)' }}
        >
          ← {lang === 'it' ? 'Torna all\'archivio' : 'Back to archive'}
        </button>
      </div>
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="p-6 max-w-3xl mx-auto">

      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm mb-6 transition-colors"
        style={{ color: 'var(--text-muted)' }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
      >
        <ArrowLeft className="w-4 h-4" />
        {t.misc.back}
      </button>

      {/* Main detail view */}
      <WorkDetailView
        work={work}
        onEdit={() => navigate(`/works/${work.id}/edit`)}
        onDelete={() => setShowDeleteModal(true)}
        onPrint={handlePrint}
        onExportPDF={handleExportPDF}
        onShowQR={handleShowQR}
      />

      {/* ── Delete confirm modal ──────────────────────────────────────── */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title={t.detail.deleteConfirm}
        message={t.detail.deleteConfirm}
        warning={t.detail.deleteWarning}
        confirmLabel={t.misc.delete}
        cancelLabel={t.misc.cancel}
        variant="danger"
      />

      {/* ── QR Code modal ─────────────────────────────────────────────── */}
      <Modal
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
        title={`QR Code — ${work.title}`}
        size="sm"
      >
        <div className="flex flex-col items-center gap-4">
          {qrDataUrl && (
            <div
              className="p-4 rounded-2xl"
              style={{ background: 'var(--bg-tertiary)' }}
            >
              <img src={qrDataUrl} alt="QR Code" className="w-40 h-40" />
            </div>
          )}

          {/* SKU */}
          <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
            {lang === 'it' ? 'Codice identificativo' : 'Identifier'}:{' '}
            <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
              {work.sku || `#${work.id}`}
            </span>
          </p>

          {/* Download button */}
          <button
            onClick={() => {
              const a = document.createElement('a')
              a.href     = qrDataUrl
              a.download = `qr-${work.sku || work.id}.png`
              a.click()
            }}
            className="text-sm transition-colors"
            style={{ color: 'var(--accent)' }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.75')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          >
            ↓ {lang === 'it' ? 'Scarica PNG' : 'Download PNG'}
          </button>
        </div>
      </Modal>

      {/* ── Template selector modal ───────────────────────────────────── */}
      {showTemplateSelector && (
        <Modal
          isOpen={showTemplateSelector}
          onClose={() => setShowTemplateSelector(false)}
          title={lang === 'it' ? 'Scegli template PDF' : 'Choose PDF template'}
          size="md"
        >
          <div className="grid grid-cols-3 gap-4">
            {(
              [
                {
                  id:   'classico' as PrintTemplate,
                  icon: '📄',
                  name: lang === 'it' ? 'Classico' : 'Classic',
                  desc: lang === 'it'
                    ? 'Header scuro, immagine sinistra, dati destra'
                    : 'Dark header, image left, data right',
                },
                {
                  id:   'moderno' as PrintTemplate,
                  icon: '🎨',
                  name: lang === 'it' ? 'Moderno'  : 'Modern',
                  desc: lang === 'it'
                    ? 'Hero image, layout contemporaneo'
                    : 'Hero image, contemporary layout',
                },
                {
                  id:   'compatto' as PrintTemplate,
                  icon: '📋',
                  name: lang === 'it' ? 'Compatto' : 'Compact',
                  desc: lang === 'it'
                    ? 'Griglia densa, ideale per fiere'
                    : 'Dense grid, ideal for fairs',
                },
              ] satisfies Array<{ id: PrintTemplate; icon: string; name: string; desc: string }>
            ).map(tpl => (
              <button
                key={tpl.id}
                onClick={() => handleTemplateSelect(tpl.id)}
                disabled={pdfLoading}
                className="p-4 rounded-xl border-2 text-left transition-all disabled:opacity-50"
                style={{
                  borderColor: 'var(--border-subtle)',
                  background:  'var(--bg-tertiary)',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)'
                  ;(e.currentTarget as HTMLElement).style.background  = 'var(--accent-subtle)'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'
                  ;(e.currentTarget as HTMLElement).style.background  = 'var(--bg-tertiary)'
                }}
              >
                <div className="text-2xl mb-2">{tpl.icon}</div>
                <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                  {tpl.name}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {tpl.desc}
                </p>
              </button>
            ))}
          </div>

          {pdfLoading && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <div className="animate-spin rounded-full h-4 w-4 border-t-2"
                   style={{ borderColor: 'var(--accent)' }} />
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {lang === 'it' ? 'Generazione in corso...' : 'Generating...'}
              </span>
            </div>
          )}
        </Modal>
      )}

    </div>
  )
}