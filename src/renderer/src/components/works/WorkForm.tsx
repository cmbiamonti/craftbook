import React, { useState } from 'react'
import { Check, Save }             from 'lucide-react'
import { Work, WorkImage }         from '../../types'
import { Input, Textarea, Select } from '../shared/Input'
import { Button }                  from '../shared/Button'
import { TagInput }                from '../shared/TagInput'
import { ImageUpload }             from '../shared/ImageUpload'
import { useAppStore }             from '../../store/appStore'
import { useT }                    from '../../i18n/useT'
import type { Translations }       from '../../i18n'
import { clsx }                    from 'clsx'

const TABS = [
  'identity', 'materials', 'physical', 'photos', 'story',
  'commercial', 'authenticity', 'provenance', 'maintenance', 'metadata',
] as const
type TabKey = typeof TABS[number]

interface WorkFormProps {
  initialWork?: Partial<Work>
  onSave:   (work: Partial<Work>, tags: string[], images: WorkImage[]) => Promise<void>
  onCancel: () => void
  isEdit?:  boolean
}

export const WorkForm: React.FC<WorkFormProps> = ({
  initialWork = {},
  onSave,
  onCancel,
  isEdit = false,
}) => {
  // ── i18n ────────────────────────────────────────────────────────────────────
  const t    = useT()                                          // ← reactive hook
  const lang = useAppStore(state => state.currentLang)        // ← reactive lang

  // ── Store — only what we need ────────────────────────────────────────────────
  // settings is NOT destructured here to avoid stale closure on lang change.
  // We read profile/currency directly from the store selector.
  const allTags     = useAppStore(state => state.allTags)
  const profileName = useAppStore(state => state.settings?.profile?.name ?? '')
  const currency    = useAppStore(state => state.settings?.currency ?? 'EUR')

  // ── UI state ─────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabKey>('identity')
  const [saving,    setSaving]    = useState(false)
  const [errors,    setErrors]    = useState<Record<string, string>>({})

  // ── Form state ───────────────────────────────────────────────────────────────
  const [form, setForm] = useState<Partial<Work>>({
    title:                '',
    sku:                  '',
    author:               profileName,      // ← from selector, not settings?.profile?.name
    currency:             currency,         // ← from selector
    condition:            t.conditions[0],
    availability:         t.availability[0],
    quantity:             1,
    certificate:          0,
    restoration_possible: 0,
    status:               'available',
    ...initialWork,
  })

  const [tags,               setTags]              = useState<string[]>(initialWork.tags      || [])
  const [images,             setImages]            = useState<WorkImage[]>(initialWork.images || [])
  const [provenanceEntries,  setProvenanceEntries] = useState<any[]>(initialWork.provenance   || [])

  // ── Tab completion ────────────────────────────────────────────────────────────
  const isTabComplete = (tab: TabKey): boolean => {
    switch (tab) {
      case 'identity':     return !!form.title
      case 'materials':    return !!(form.materials || form.technique)
      case 'physical':     return !!(form.height_cm || form.weight_kg)
      case 'photos':       return images.length > 0
      case 'story':        return !!(form.narrative_description || form.inspiration)
      case 'commercial':   return form.price != null
      case 'authenticity': return !!(form.certificate || form.serial_number)
      case 'provenance':   return provenanceEntries.length > 0
      case 'maintenance':  return !!form.care_instructions
      case 'metadata':     return tags.length > 0
    }
  }
  const compiledSections = TABS.filter(isTabComplete).length

  // ── Field helpers ─────────────────────────────────────────────────────────────
  const setField = (key: keyof Work) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      let val: string | number | undefined
      if (e.target.type === 'number') {
        val = parseFloat(e.target.value) || undefined
      } else if (e.target.type === 'checkbox') {
        val = (e.target as HTMLInputElement).checked ? 1 : 0
      } else {
        val = e.target.value
      }
      setForm(prev => ({ ...prev, [key]: val }))
      if (errors[key]) setErrors(prev => { const n = { ...prev }; delete n[key]; return n })
    }

  const setVal = (key: keyof Work, val: any) =>
    setForm(prev => ({ ...prev, [key]: val }))

  // ── SKU generation ────────────────────────────────────────────────────────────
  const generateSKU = async () => {
    const sku = await window.craftbook.works.generateSKU(form.category)
    setForm(prev => ({ ...prev, sku }))
  }

  // ── Validation ────────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!form.title?.trim()) errs.title = t.form.s1.titleRequired
    setErrors(errs)
    if (Object.keys(errs).length > 0) { setActiveTab('identity'); return false }
    return true
  }

  // ── Save ──────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try { await onSave(form, tags, images) }
    finally { setSaving(false) }
  }

  // ── File picker ───────────────────────────────────────────────────────────────
  const handleSelectFiles = () => window.craftbook.images.selectFiles()

  // ── Option arrays — rebuilt when t changes (lang switch) ─────────────────────
  const placeholder      = t.form.s1.selectPlaceholder
  const categoryOptions  = [{ value: '', label: placeholder }, ...t.categories.map(c => ({ value: c, label: c }))]
  const typeOptions      = [{ value: '', label: placeholder }, ...t.objectTypes.map(c => ({ value: c, label: c }))]
  const conditionOptions = t.conditions.map(c => ({ value: c, label: c }))
  const availOptions     = t.availability.map(c => ({ value: c, label: c }))
  const styleOptions     = [{ value: '', label: placeholder }, ...t.styles.map(s => ({ value: s, label: s }))]

  const currentIndex = TABS.indexOf(activeTab)

  const tabLabels: Record<TabKey, string> = {
    identity:     t.form.tab.identity,
    materials:    t.form.tab.materials,
    physical:     t.form.tab.physical,
    photos:       t.form.tab.photos,
    story:        t.form.tab.story,
    commercial:   t.form.tab.commercial,
    authenticity: t.form.tab.authenticity,
    provenance:   t.form.tab.provenance,
    maintenance:  t.form.tab.maintenance,
    metadata:     t.form.tab.metadata,
  }

  // Section counter — localised
  const sectionOf = (n: number) =>
    lang === 'it' ? `Sezione ${n} di 10` : `Section ${n} of 10`

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)' }}
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div
        className="flex items-center justify-between px-6 py-4"
        style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-tertiary)' }}
      >
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          {isEdit ? t.form.editWork : t.form.newWork}
        </h2>
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
          • {compiledSections}/10 {t.form.sectionsCompiled}
        </span>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────────── */}
      <div className="flex gap-1 px-4 pt-4 overflow-x-auto scrollbar-hide flex-wrap">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium
                       transition-all duration-200 whitespace-nowrap"
            style={{
              background: activeTab === tab
                ? 'var(--accent)'
                : isTabComplete(tab) ? 'var(--bg-tertiary)' : 'transparent',
              color: activeTab === tab
                ? '#fff'
                : isTabComplete(tab) ? 'var(--text-primary)' : 'var(--text-muted)',
              border: isTabComplete(tab) && activeTab !== tab
                ? '1px solid var(--border-subtle)'
                : '1px solid transparent',
            }}
          >
            {isTabComplete(tab) && activeTab !== tab && (
              <Check className="w-3 h-3 text-emerald-400" />
            )}
            {tabLabels[tab]}
          </button>
        ))}
      </div>

      {/* ── Tab content ─────────────────────────────────────────────────── */}
      <div className="p-6 min-h-[380px]">

        {/* S1 — Identity */}
        {activeTab === 'identity' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(1)} — {t.form.s1.title}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Input
                  label={t.form.s1.workTitle}
                  required
                  value={form.title || ''}
                  onChange={setField('title')}
                  error={errors.title}
                  placeholder={t.form.s1.workTitlePlaceholder}
                />
              </div>
              <Input
                label={t.form.s1.sku}
                value={form.sku || ''}
                onChange={setField('sku')}
                placeholder={t.form.s1.skuPlaceholder}
              />
              <div className="flex items-end">
                <Button variant="outline" size="sm" onClick={generateSKU}>
                  {t.form.s1.generateSKU}
                </Button>
              </div>
              <Input
                label={t.form.s1.author}
                value={form.author || ''}
                onChange={setField('author')}
              />
              <Input
                label={t.form.s1.creationDate}
                type="date"
                value={form.creation_date || ''}
                onChange={setField('creation_date')}
              />
              <Input
                label={t.form.s1.productionPlace}
                value={form.production_place || ''}
                onChange={setField('production_place')}
                placeholder={t.form.s1.productionPlaceholder}
              />
              <Select
                label={t.form.s1.category}
                options={categoryOptions}
                value={form.category || ''}
                onChange={e => {
                  setVal('category', e.target.value)
                  if (!form.sku) generateSKU()
                }}
              />
              <Select
                label={t.form.s1.objectType}
                options={typeOptions}
                value={form.object_type || ''}
                onChange={setField('object_type')}
              />
            </div>
          </div>
        )}

        {/* S2 — Materials */}
        {activeTab === 'materials' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(2)} — {t.form.s2.title}
            </p>
            <Textarea
              label={t.form.s2.materials}
              value={form.materials || ''}
              onChange={setField('materials')}
              placeholder={t.form.s2.materialsPlaceholder}
              rows={2}
            />
            <Input
              label={t.form.s2.materialsProvenance}
              value={form.materials_provenance || ''}
              onChange={setField('materials_provenance')}
              placeholder={t.form.s2.materialsProvenancePlaceholder}
            />
            <Input
              label={t.form.s2.technique}
              value={form.technique || ''}
              onChange={setField('technique')}
              placeholder={t.form.s2.techniquePlaceholder}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t.form.s2.workTimeHours}
                type="number"
                min="0"
                step="0.5"
                value={form.work_time_hours || ''}
                onChange={setField('work_time_hours')}
                placeholder={t.form.s2.workTimePlaceholder}
              />
            </div>
            <Textarea
              label={t.form.s2.productionProcess}
              value={form.production_process || ''}
              onChange={setField('production_process')}
              placeholder={t.form.s2.productionProcessPlaceholder}
              rows={3}
            />
          </div>
        )}

        {/* S3 — Physical */}
        {activeTab === 'physical' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(3)} — {t.form.s3.title}
            </p>
            <div className="grid grid-cols-3 gap-4">
              <Input
                label={t.form.s3.height}
                type="number" min="0" step="0.1"
                value={form.height_cm || ''}
                onChange={setField('height_cm')}
                placeholder={t.form.s3.heightPlaceholder}
              />
              <Input
                label={t.form.s3.width}
                type="number" min="0" step="0.1"
                value={form.width_cm || ''}
                onChange={setField('width_cm')}
                placeholder={t.form.s3.widthPlaceholder}
              />
              <Input
                label={t.form.s3.depth}
                type="number" min="0" step="0.1"
                value={form.depth_cm || ''}
                onChange={setField('depth_cm')}
                placeholder={t.form.s3.depthPlaceholder}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label={t.form.s3.weight}
                type="number" min="0" step="0.01"
                value={form.weight_kg || ''}
                onChange={setField('weight_kg')}
                placeholder={t.form.s3.weightPlaceholder}
              />
              <Select
                label={t.form.s3.condition}
                options={conditionOptions}
                value={form.condition || conditionOptions[0].value}
                onChange={setField('condition')}
              />
            </div>
            <Input
              label={t.form.s3.colors}
              value={form.colors || ''}
              onChange={setField('colors')}
              placeholder={t.form.s3.colorsPlaceholder}
            />
            <Textarea
              label={t.form.s3.variants}
              value={form.variants || ''}
              onChange={setField('variants')}
              placeholder={t.form.s3.variantsPlaceholder}
              rows={2}
            />
          </div>
        )}

        {/* S4 — Photos */}
        {activeTab === 'photos' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(4)} — {t.form.s4.title}
            </p>
            <ImageUpload
              images={images}
              onImagesChange={setImages}
              onSelectFiles={handleSelectFiles}
              maxImages={8}
              labels={{
                mainPhoto:        t.form.s4.mainPhoto,
                additionalPhotos: t.form.s4.additionalPhotos,
                dragDrop:         t.form.s4.dragDrop,
                browse:           t.form.s4.browse,
                formats:          t.form.s4.formats,
                setMain:          t.form.s4.setMain,
                change:           t.form.s4.change,
                remove:           t.form.s4.remove,
              }}
            />
            <Input
              label={t.form.s4.photoNotes}
              value={form.photo_notes || ''}
              onChange={setField('photo_notes')}
              placeholder={t.form.s4.photoNotesPlaceholder}
            />
            <Input
              label={t.form.s4.videoUrl}
              value={form.video_url || ''}
              onChange={setField('video_url')}
              placeholder={t.form.s4.videoUrlPlaceholder}
            />
            <Input
              label={t.form.s4.drawingsNotes}
              value={form.drawings_notes || ''}
              onChange={setField('drawings_notes')}
              placeholder={t.form.s4.drawingsNotesPlaceholder}
            />
          </div>
        )}

        {/* S5 — Story */}
        {activeTab === 'story' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(5)} — {t.form.s5.title}
            </p>
            <Textarea
              label={t.form.s5.narrativeDescription}
              value={form.narrative_description || ''}
              onChange={setField('narrative_description')}
              placeholder={t.form.s5.narrativePlaceholder}
              rows={4}
            />
            <Textarea
              label={t.form.s5.inspiration}
              value={form.inspiration || ''}
              onChange={setField('inspiration')}
              placeholder={t.form.s5.inspirationPlaceholder}
              rows={2}
            />
            <Input
              label={t.form.s5.craftTradition}
              value={form.craft_tradition || ''}
              onChange={setField('craft_tradition')}
              placeholder={t.form.s5.craftTraditionPlaceholder}
            />
            <Textarea
              label={t.form.s5.culturalMeaning}
              value={form.cultural_meaning || ''}
              onChange={setField('cultural_meaning')}
              placeholder={t.form.s5.culturalMeaningPlaceholder}
              rows={2}
            />
            <Input
              label={t.form.s5.awards}
              value={form.awards || ''}
              onChange={setField('awards')}
              placeholder={t.form.s5.awardsPlaceholder}
            />
          </div>
        )}

        {/* S6 — Commercial */}
        {activeTab === 'commercial' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(6)} — {t.form.s6.title}
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <Input
                  label={t.form.s6.price}
                  type="number" min="0" step="0.01"
                  value={form.price || ''}
                  onChange={setField('price')}
                  placeholder={t.form.s6.pricePlaceholder}
                />
              </div>
              <Select
                label={t.form.s6.currency}
                options={[
                  { value: 'EUR', label: '€ EUR' },
                  { value: 'USD', label: '$ USD' },
                  { value: 'GBP', label: '£ GBP' },
                  { value: 'CHF', label: 'CHF'   },
                  { value: 'JPY', label: '¥ JPY' },
                ]}
                value={form.currency || 'EUR'}
                onChange={setField('currency')}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select
                label={t.form.s6.availability}
                options={availOptions}
                value={form.availability || availOptions[0].value}
                onChange={e => {
                  setVal('availability', e.target.value)
                  const soldVals = ['Venduto', 'Sold']
                  setVal('status', soldVals.includes(e.target.value) ? 'sold' : 'available')
                }}
              />
              <Input
                label={t.form.s6.quantity}
                type="number" min="0"
                value={form.quantity || ''}
                onChange={setField('quantity')}
              />
            </div>
            <Input
              label={t.form.s6.salesChannels}
              value={form.sales_channels || ''}
              onChange={setField('sales_channels')}
              placeholder={t.form.s6.salesChannelsPlaceholder}
            />
            <Textarea
              label={t.form.s6.shippingNotes}
              value={form.shipping_notes || ''}
              onChange={setField('shipping_notes')}
              placeholder={t.form.s6.shippingNotesPlaceholder}
              rows={2}
            />
            <Input
              label={t.form.s6.shippingCostPct}
              type="number" min="0" max="100"
              value={form.shipping_cost_pct || ''}
              onChange={setField('shipping_cost_pct')}
              placeholder={t.form.s6.shippingCostPlaceholder}
            />
          </div>
        )}

        {/* S7 — Authenticity */}
        {activeTab === 'authenticity' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(7)} — {t.form.s7.title}
            </p>
            <div
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-subtle)' }}
            >
              <input
                type="checkbox"
                id="certificate"
                checked={!!form.certificate}
                onChange={e => setVal('certificate', e.target.checked ? 1 : 0)}
                className="w-4 h-4 rounded accent-craft-500"
              />
              <label htmlFor="certificate" className="text-sm cursor-pointer"
                     style={{ color: 'var(--text-primary)' }}>
                {t.form.s7.certificate}
              </label>
            </div>
            <Input
              label={t.form.s7.signature}
              value={form.signature || ''}
              onChange={setField('signature')}
              placeholder={t.form.s7.signaturePlaceholder}
            />
            <Input
              label={t.form.s7.serialNumber}
              value={form.serial_number || ''}
              onChange={setField('serial_number')}
              placeholder={t.form.s7.serialNumberPlaceholder}
            />
            <Input
              label={t.form.s7.editionLimited}
              value={form.edition_limited || ''}
              onChange={setField('edition_limited')}
              placeholder={t.form.s7.editionLimitedPlaceholder}
            />
            <Textarea
              label={t.form.s7.documentsNotes}
              value={form.documents_notes || ''}
              onChange={setField('documents_notes')}
              placeholder={t.form.s7.documentsNotesPlaceholder}
              rows={2}
            />
          </div>
        )}

        {/* S8 — Provenance */}
        {activeTab === 'provenance' && (
          <ProvenanceSection
            entries={provenanceEntries}
            onChange={setProvenanceEntries}
            t={t}
            sectionLabel={sectionOf(8)}
          />
        )}

        {/* S9 — Maintenance */}
        {activeTab === 'maintenance' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(9)} — {t.form.s9.title}
            </p>
            <Textarea
              label={t.form.s9.careInstructions}
              value={form.care_instructions || ''}
              onChange={setField('care_instructions')}
              rows={3}
              placeholder={t.form.s9.careInstructionsPlaceholder}
            />
            <Input
              label={t.form.s9.materialSensitivity}
              value={form.material_sensitivity || ''}
              onChange={setField('material_sensitivity')}
              placeholder={t.form.s9.materialSensitivityPlaceholder}
            />
            <Input
              label={t.form.s9.cleaningMethod}
              value={form.cleaning_method || ''}
              onChange={setField('cleaning_method')}
              placeholder={t.form.s9.cleaningMethodPlaceholder}
            />
            <div
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-subtle)' }}
            >
              <input
                type="checkbox"
                id="restoration"
                checked={!!form.restoration_possible}
                onChange={e => setVal('restoration_possible', e.target.checked ? 1 : 0)}
                className="w-4 h-4 rounded accent-craft-500"
              />
              <label htmlFor="restoration" className="text-sm cursor-pointer"
                     style={{ color: 'var(--text-primary)' }}>
                {t.form.s9.restorationPossible}
              </label>
            </div>
          </div>
        )}

        {/* S10 — Metadata */}
        {activeTab === 'metadata' && (
          <div className="space-y-4">
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {sectionOf(10)} — {t.form.s10.title}
            </p>
            <TagInput
              label={t.form.s10.tags}
              tags={tags}
              onChange={setTags}
              placeholder={t.form.s10.tagsPlaceholder}
              hint={t.form.s10.tagsHint}
              suggestions={allTags.map(tag => tag.tag)}
            />
            <Select
              label={t.form.s10.style}
              options={styleOptions}
              value={form.style || ''}
              onChange={setField('style')}
            />
            <Input
              label={t.form.s10.geographicArea}
              value={form.geographic_area || ''}
              onChange={setField('geographic_area')}
              placeholder={t.form.s10.geographicAreaPlaceholder}
            />
            <Input
              label={t.form.s10.periodCollection}
              value={form.period_collection || ''}
              onChange={setField('period_collection')}
              placeholder={t.form.s10.periodCollectionPlaceholder}
            />
          </div>
        )}
      </div>

      {/* ── Footer navigation ────────────────────────────────────────────── */}
      <div
        className="flex items-center justify-between px-6 py-4 gap-4"
        style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-tertiary)' }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (currentIndex > 0) setActiveTab(TABS[currentIndex - 1])
            else onCancel()
          }}
        >
          ← {currentIndex === 0 ? t.form.cancel : t.form.prev}
        </Button>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5 flex-1 justify-center">
          {TABS.map((tab, idx) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              title={tabLabels[tab]}
              className="transition-all duration-200 rounded-full"
              style={{
                width:      idx === currentIndex ? '20px' : '6px',
                height:     '6px',
                background: isTabComplete(tab)
                  ? 'var(--accent)'
                  : idx === currentIndex
                    ? 'var(--border-strong)'
                    : 'var(--border-subtle)',
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          {(isEdit || currentIndex === TABS.length - 1) && (
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              onClick={handleSave}
              icon={<Save className="w-4 h-4" />}
            >
              {t.form.save}
            </Button>
          )}
          {currentIndex < TABS.length - 1 && (
            <Button
              variant={isEdit ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => setActiveTab(TABS[currentIndex + 1])}
            >
              {t.form.next} →
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── ProvenanceSection ────────────────────────────────────────────────────────
// Type uses Translations directly — no dependency on useTranslations function
interface ProvenanceSectionProps {
  entries:      any[]
  onChange:     (entries: any[]) => void
  t:            Translations              // ← corretto: tipo diretto, non ReturnType<typeof useTranslations>
  sectionLabel: string
}

const ProvenanceSection: React.FC<ProvenanceSectionProps> = ({
  entries, onChange, t, sectionLabel,
}) => {
  const [newEntry, setNewEntry] = useState({
    owner_name: '', event_type: 'exhibition', event_name: '',
    location:   '', date_from:  '',           date_to:    '', notes: '',
  })

  const addEntry = () => {
    if (!newEntry.owner_name && !newEntry.event_name) return
    onChange([...entries, { ...newEntry, id: Date.now() }])
    setNewEntry({
      owner_name: '', event_type: 'exhibition', event_name: '',
      location:   '', date_from:  '',           date_to:    '', notes: '',
    })
  }

  const removeEntry = (idx: number) =>
    onChange(entries.filter((_, i) => i !== idx))

  const eventTypeOptions = Object.entries(t.form.s8.types).map(([k, v]) => ({
    value: k, label: v as string,
  }))

  return (
    <div className="space-y-4">
      <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
        {sectionLabel} — {t.form.s8.title}
      </p>

      {entries.map((entry, idx) => (
        <div
          key={entry.id || idx}
          className="rounded-xl p-3"
          style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                {entry.event_name || entry.owner_name}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {entry.event_type}
                {entry.location  && ` · ${entry.location}`}
                {entry.date_from && ` · ${entry.date_from}`}
              </p>
            </div>
            <button
              onClick={() => removeEntry(idx)}
              className="ml-2 transition-colors"
              style={{ color: 'var(--text-faint)' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-faint)')}
              aria-label={t.misc.remove}
            >
              ✕
            </button>
          </div>
          {entry.notes && (
            <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>
              {entry.notes}
            </p>
          )}
        </div>
      ))}

      <div
        className="rounded-xl p-4 space-y-3 border-dashed border-2"
        style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}
      >
        <p className="text-xs font-medium uppercase tracking-wider"
           style={{ color: 'var(--text-muted)' }}>
          + {t.form.s8.addEntry}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label={t.form.s8.ownerName}
            value={newEntry.owner_name}
            onChange={e => setNewEntry(prev => ({ ...prev, owner_name: e.target.value }))}
          />
          <Select
            label={t.form.s8.eventType}
            options={eventTypeOptions}
            value={newEntry.event_type}
            onChange={e => setNewEntry(prev => ({ ...prev, event_type: e.target.value }))}
          />
          <Input
            label={t.form.s8.eventName}
            value={newEntry.event_name}
            onChange={e => setNewEntry(prev => ({ ...prev, event_name: e.target.value }))}
          />
          <Input
            label={t.form.s8.location}
            value={newEntry.location}
            onChange={e => setNewEntry(prev => ({ ...prev, location: e.target.value }))}
          />
          <Input
            label={t.form.s8.dateFrom}
            type="date"
            value={newEntry.date_from}
            onChange={e => setNewEntry(prev => ({ ...prev, date_from: e.target.value }))}
          />
          <Input
            label={t.form.s8.dateTo}
            type="date"
            value={newEntry.date_to}
            onChange={e => setNewEntry(prev => ({ ...prev, date_to: e.target.value }))}
          />
        </div>
        <Textarea
          label={t.form.s8.notes}
          value={newEntry.notes}
          onChange={e => setNewEntry(prev => ({ ...prev, notes: e.target.value }))}
          rows={2}
        />
        <Button variant="secondary" size="sm" onClick={addEntry}>
          + {t.form.s8.addEntry}
        </Button>
      </div>
    </div>
  )
}