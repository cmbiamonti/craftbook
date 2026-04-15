import React, { useState } from 'react'
import {
  ChevronDown, ChevronUp,
  Printer, Pencil, Trash2, QrCode, Download,
} from 'lucide-react'
import { Work }        from '../../types'
import { Badge }       from '../shared/Badge'
import { clsx }        from 'clsx'
import { useAppStore } from '../../store/appStore'
import { useT }        from '../../i18n/useT'   // ← useT invece di useTranslations

// ─── AccordionSection ─────────────────────────────────────────────────────────
interface AccordionSectionProps {
  title:        string
  icon:         string
  defaultOpen?: boolean
  children:     React.ReactNode
}

const AccordionSection: React.FC<AccordionSectionProps> = ({
  title, icon, defaultOpen = false, children,
}) => {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ border: '1px solid var(--border-subtle)' }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors"
        style={{ background: 'var(--bg-tertiary)' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-secondary)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
      >
        <span
          className="flex items-center gap-2 text-sm font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          <span>{icon}</span>
          {title}
        </span>
        {open
          ? <ChevronUp   className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          : <ChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        }
      </button>
      {open && (
        <div className="px-4 py-4" style={{ background: 'var(--bg-primary)' }}>
          {children}
        </div>
      )}
    </div>
  )
}

// ─── DetailRow ────────────────────────────────────────────────────────────────
interface DetailRowProps {
  label:  string
  value?: string | number | null
  wide?:  boolean
}

const DetailRow: React.FC<DetailRowProps> = ({ label, value, wide = false }) => {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className={clsx('flex flex-col gap-0.5', wide && 'col-span-2')}>
      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </div>
  )
}

// ─── WorkDetailView ───────────────────────────────────────────────────────────
interface WorkDetailViewProps {
  work:        Work
  onEdit:      () => void
  onDelete:    () => void
  onPrint:     () => void
  onExportPDF: () => void
  onShowQR:    () => void
}

export const WorkDetailView: React.FC<WorkDetailViewProps> = ({
  work, onEdit, onDelete, onPrint, onExportPDF, onShowQR,
}) => {
  // ── useT() legge currentLang dallo store — reattivo al cambio lingua ────
  const t    = useT()
  const lang = useAppStore(state => state.currentLang)   // 'it' | 'en'

  const primaryImage = work.images?.find(i => i.is_primary === 1) || work.images?.[0]
  const otherImages  = work.images?.filter(i => i !== primaryImage) || []

  const availBadgeVariant = (): 'craft' | 'danger' | 'success' => {
    const a = work.availability || ''
    if (a.includes('unico') || a.includes('kind'))       return 'craft'
    if (a.includes('Venduto') || a.includes('Sold'))     return 'danger'
    return 'success'
  }

  // ── Inline labels not in t.detail.fields ─────────────────────────────────
  // These react to lang changes because lang comes from currentLang atom
  const lbl = {
    technique:           lang === 'it' ? 'Tecnica'                : 'Technique',
    materials:           lang === 'it' ? 'Materiali'              : 'Materials',
    colors:              lang === 'it' ? 'Colori'                 : 'Colors',
    workTime:            lang === 'it' ? 'Tempo lavorazione'      : 'Work time',
    workTimeUnit:        lang === 'it' ? 'ore'                    : 'h',
    productionProcess:   lang === 'it' ? 'Processo produttivo'    : 'Production process',
    description:         lang === 'it' ? 'Descrizione'            : 'Description',
    inspiration:         lang === 'it' ? 'Ispirazione'            : 'Inspiration',
    craftTradition:      lang === 'it' ? 'Tradizione artigianale' : 'Craft tradition',
    awards:              lang === 'it' ? 'Premi / Riconoscimenti' : 'Awards / Recognition',
    salesChannels:       lang === 'it' ? 'Canali vendita'         : 'Sales channels',
    shippingNotes:       lang === 'it' ? 'Note spedizione'        : 'Shipping notes',
    certificate:         lang === 'it' ? 'Certificato'            : 'Certificate',
    certificateYes:      lang === 'it' ? '✓ Presente'             : '✓ Present',
    signature:           lang === 'it' ? 'Firma'                  : 'Signature',
    serialNo:            lang === 'it' ? 'N° serie'               : 'Serial no.',
    edition:             lang === 'it' ? 'Edizione'               : 'Edition',
    careInstructions:    lang === 'it' ? 'Istruzioni cura'        : 'Care instructions',
    materialSensitivity: lang === 'it' ? 'Sensibilità materiali'  : 'Material sensitivity',
    cleaning:            lang === 'it' ? 'Pulizia'                : 'Cleaning',
    restoration:         lang === 'it' ? 'Restauro possibile'     : 'Restoration possible',
    restorationYes:      lang === 'it' ? '✓ Sì'                   : '✓ Yes',
    restorationNo:       lang === 'it' ? '✗ No'                   : '✗ No',
    style:               lang === 'it' ? 'Stile'                  : 'Style',
    geoArea:             lang === 'it' ? 'Area geografica'        : 'Geographic area',
    periodCollection:    lang === 'it' ? 'Periodo / Collezione'   : 'Period / Collection',
    detailAlt:           lang === 'it' ? 'Dettaglio'              : 'Detail',
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">

      {/* ── Header card ──────────────────────────────────────────────── */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex gap-4 p-4">

          {/* Thumbnail */}
          <div
            className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0"
            style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }}
          >
            {primaryImage ? (
              <img
                src={`file://${primaryImage.path}`}
                alt={work.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-3xl">🏺</div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            {work.sku && (
              <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                {work.sku}
              </p>
            )}
            <h2
              className="text-xl font-serif font-semibold mt-0.5 leading-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {work.title}
            </h2>
            {work.price != null && (
              <p className="font-bold text-lg mt-1" style={{ color: 'var(--accent)' }}>
                {work.currency}{' '}
                {work.price.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB')}
              </p>
            )}
            {work.availability && (
              <div className="mt-2">
                <Badge variant={availBadgeVariant()}>{work.availability}</Badge>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 px-4 pb-4 flex-wrap">
          <button
            onClick={onPrint}
            className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-xl font-medium text-white transition-all"
            style={{ background: 'var(--accent)' }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          >
            <Printer className="w-4 h-4" />
            {t.detail.print}
          </button>

          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-xl transition-colors"
            style={{ border: '1px solid var(--border-medium)', color: 'var(--text-secondary)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
          >
            <Pencil className="w-4 h-4" />
            {t.detail.edit}
          </button>

          <button
            onClick={onExportPDF}
            className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl transition-colors"
            style={{ border: '1px solid var(--border-medium)', color: 'var(--text-secondary)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            title={t.detail.exportPDF}
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={onShowQR}
            className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl transition-colors"
            style={{ border: '1px solid var(--border-medium)', color: 'var(--text-secondary)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            title={t.detail.qrCode}
          >
            <QrCode className="w-4 h-4" />
          </button>

          <button
            onClick={onDelete}
            className="ml-auto flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl transition-colors"
            style={{ border: '1px solid #7f1d1d', color: '#f87171' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = '#dc2626')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = '#7f1d1d')}
            title={t.detail.delete}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Gallery ──────────────────────────────────────────────────── */}
      {otherImages.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {otherImages.map((img, i) => (
            <div
              key={i}
              className="aspect-square rounded-xl overflow-hidden"
              style={{ border: '1px solid var(--border-subtle)', background: 'var(--bg-primary)' }}
            >
              <img
                src={`file://${img.path}`}
                alt={`${lbl.detailAlt} ${i + 1}`}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
          ))}
        </div>
      )}

      {/* ── Accordion sections ────────────────────────────────────────── */}

      {/* Identity & Physical */}
      <AccordionSection title={t.detail.sections.identity} icon="🏺" defaultOpen={true}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          <DetailRow label={t.detail.fields.category}   value={work.category} />
          <DetailRow label={lbl.technique}              value={work.technique} />
          <DetailRow
            label={t.detail.fields.dimensions}
            value={(() => {
              const dims = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)
              return dims.length ? dims.join(' × ') + ' cm' : null
            })()}
          />
          <DetailRow
            label={t.detail.fields.weight}
            value={work.weight_kg ? `${work.weight_kg} kg` : null}
          />
          <DetailRow label={t.detail.fields.condition}  value={work.condition} />
          <DetailRow label={lbl.materials}              value={work.materials} />
          <DetailRow label={lbl.colors}                 value={work.colors} />
          <DetailRow
            label={lbl.workTime}
            value={work.work_time_hours
              ? `${work.work_time_hours} ${lbl.workTimeUnit}`
              : null
            }
          />
          {work.production_process && (
            <div className="col-span-2">
              <DetailRow
                label={lbl.productionProcess}
                value={work.production_process}
                wide
              />
            </div>
          )}
        </div>
      </AccordionSection>

      {/* Story */}
      <AccordionSection title={t.detail.sections.story} icon="📖">
        <div className="space-y-3">
          {work.narrative_description && (
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                {lbl.description}
              </p>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {work.narrative_description}
              </p>
            </div>
          )}
          {work.inspiration && (
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                {lbl.inspiration}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {work.inspiration}
              </p>
            </div>
          )}
          {work.craft_tradition && (
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                {lbl.craftTradition}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {work.craft_tradition}
              </p>
            </div>
          )}
          {work.awards && (
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                {lbl.awards}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {work.awards}
              </p>
            </div>
          )}
        </div>
      </AccordionSection>

      {/* Commercial */}
      <AccordionSection title={t.detail.sections.commercial} icon="🏷️">
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          <DetailRow
            label={t.detail.fields.price}
            value={work.price != null ? `${work.currency} ${work.price}` : null}
          />
          <DetailRow label={t.detail.fields.availability} value={work.availability} />
          <DetailRow label={t.detail.fields.quantity}     value={work.quantity} />
          <DetailRow label={lbl.salesChannels}            value={work.sales_channels} />
          <DetailRow label={lbl.shippingNotes}            value={work.shipping_notes} />
        </div>
      </AccordionSection>

      {/* Authenticity */}
      <AccordionSection title={t.detail.sections.authenticity} icon="🔏">
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          <DetailRow
            label={lbl.certificate}
            value={work.certificate ? lbl.certificateYes : null}
          />
          <DetailRow label={lbl.signature} value={work.signature} />
          <DetailRow label={lbl.serialNo}  value={work.serial_number} />
          <DetailRow label={lbl.edition}   value={work.edition_limited} />
        </div>
      </AccordionSection>

      {/* Maintenance */}
      <AccordionSection title={t.detail.sections.maintenance} icon="🔧">
        <div className="space-y-3">
          {work.care_instructions && (
            <DetailRow label={lbl.careInstructions}     value={work.care_instructions} />
          )}
          {work.material_sensitivity && (
            <DetailRow label={lbl.materialSensitivity}  value={work.material_sensitivity} />
          )}
          {work.cleaning_method && (
            <DetailRow label={lbl.cleaning}             value={work.cleaning_method} />
          )}
          {work.restoration_possible != null && (
            <DetailRow
              label={lbl.restoration}
              value={work.restoration_possible ? lbl.restorationYes : lbl.restorationNo}
            />
          )}
        </div>
      </AccordionSection>

      {/* Provenance */}
      {work.provenance && work.provenance.length > 0 && (
        <AccordionSection title={t.detail.sections.provenance} icon="🗺️">
          <div className="space-y-3">
            {work.provenance.map((p: any, i: number) => (
              <div
                key={i}
                className="rounded-xl p-3"
                style={{
                  border:     '1px solid var(--border-subtle)',
                  background: 'var(--bg-secondary)',
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {p.event_name || p.owner_name}
                  </span>
                  <Badge variant="default" size="sm">{p.event_type}</Badge>
                </div>
                <div
                  className="grid grid-cols-2 gap-2 text-xs"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {p.location  && <span>📍 {p.location}</span>}
                  {p.date_from && (
                    <span>📅 {p.date_from}{p.date_to ? ` → ${p.date_to}` : ''}</span>
                  )}
                </div>
                {p.notes && (
                  <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>
                    {p.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        </AccordionSection>
      )}

      {/* Metadata */}
      <AccordionSection title={t.detail.sections.metadata} icon="🔍">
        <div className="space-y-3">
          {work.tags && work.tags.length > 0 && (
            <div>
              <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                {t.detail.fields.tags}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {work.tags.map(tag => (
                  <span
                    key={tag}
                    className="text-xs px-2.5 py-1 rounded-lg"
                    style={{
                      background: 'var(--bg-tertiary)',
                      color:      'var(--text-secondary)',
                      border:     '1px solid var(--border-subtle)',
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <DetailRow label={lbl.style}            value={work.style} />
            <DetailRow label={lbl.geoArea}          value={work.geographic_area} />
            <DetailRow label={lbl.periodCollection} value={work.period_collection} />
          </div>
        </div>
      </AccordionSection>

    </div>
  )
}