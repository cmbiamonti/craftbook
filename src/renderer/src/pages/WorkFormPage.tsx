import React, { useEffect, useState } from 'react'
import { useParams, useNavigate }  from 'react-router-dom'
import { ArrowLeft }               from 'lucide-react'
import { Work, WorkImage }         from '../types'
import { WorkForm }                from '../components/works/WorkForm'
import { useAppStore }             from '../store/appStore'
import { useTranslations }         from '../i18n'
import toast                       from 'react-hot-toast'

export const WorkFormPage: React.FC = () => {
  const { id }       = useParams<{ id: string }>()
  const navigate     = useNavigate()
  const { settings, loadWorks, loadStats } = useAppStore()
  const lang = settings?.language || 'it'
  const t    = useTranslations(lang)

  const isEdit = !!id && id !== 'new'

  const [initialWork, setInitialWork] = useState<Partial<Work> | undefined>()
  const [loading,     setLoading]     = useState(isEdit)

  // Load existing work for edit mode
  useEffect(() => {
    if (!isEdit || !id) return
    setLoading(true)
    window.craftbook.works.getById(parseInt(id))
      .then(work => {
        setInitialWork(work as Work)
        setLoading(false)
      })
      .catch(err => {
        console.error('[WorkFormPage] Load error:', err)
        setLoading(false)
      })
  }, [id, isEdit])

  const handleSave = async (
    work:   Partial<Work>,
    tags:   string[],
    images: WorkImage[]
  ) => {
    try {
      if (isEdit && id) {
        const workId = parseInt(id)

        // ── 1. Update work fields ────────────────────────────────────────
        await window.craftbook.works.update(workId, work, tags)

        // ── 2. Reconcile images ──────────────────────────────────────────
        // Get current images from DB
        const currentImages = (initialWork?.images ?? []) as WorkImage[]

        // Images that exist in DB (have an id) and are still in the form
        const keptImageIds = new Set(
          images.filter(i => i.id != null).map(i => i.id!)
        )

        // Images in DB that were removed from the form
        const removedImages = currentImages.filter(
          i => i.id != null && !keptImageIds.has(i.id!)
        )

        // Delete removed images (from DB + disk)
        for (const img of removedImages) {
          await window.craftbook.images.delete(img.id!, img.path)
        }

        // New images (no id yet — local paths from file picker)
        const newImages = images.filter(i => i.id == null)

        if (newImages.length > 0) {
          // Upload copies to userData/images folder
          const paths    = newImages.map(i => i.path)
          const uploaded = await window.craftbook.images.upload(workId, paths)

          // After upload, update positions for newly created images
          if (uploaded.length > 0) {
            // Find the first new image's position in the full images array
            const newStartPos = images.filter(i => i.id != null).length

            await window.craftbook.images.updatePositions(
              uploaded.map((u: any, idx: number) => ({
                id:       u.id,
                position: newStartPos + idx,
              }))
            )
          }
        }

        // ── 3. Update positions for kept images ──────────────────────────
        const keptImages = images.filter(i => i.id != null)
        if (keptImages.length > 0) {
          await window.craftbook.images.updatePositions(
            keptImages.map((img, pos) => ({
              id:       img.id!,
              position: pos,
            }))
          )
        }

        // ── 4. Set primary image ─────────────────────────────────────────
        //
        // KEY FIX: determine which image should be primary
        // after all operations are complete.
        //
        // The primary image in the form state is the one the user
        // marked with is_primary = 1. We need to find its DB id.
        const formPrimary = images.find(i => i.is_primary === 1)

        if (formPrimary) {
          if (formPrimary.id != null) {
            // Existing image marked as primary
            await window.craftbook.images.setPrimary(workId, formPrimary.id)
          } else {
            // It's a newly uploaded image — find its uploaded record
            // by matching original path (before copy)
            const newImages2     = images.filter(i => i.id == null)
            const newPrimaryIdx  = newImages2.findIndex(
              i => i.path === formPrimary.path
            )

            if (newPrimaryIdx >= 0) {
              // Re-fetch images from DB to get the new ids
              const dbImages = await window.craftbook.works.getById(workId)
                .then((w: any) => (w?.images ?? []) as WorkImage[])

              // The newly uploaded images should be at the end
              // ordered by position
              const dbSorted   = [...dbImages].sort(
                (a, b) => (a.position ?? 0) - (b.position ?? 0)
              )
              const dbNewStart = keptImages.length
              const dbPrimary  = dbSorted[dbNewStart + newPrimaryIdx]

              if (dbPrimary?.id) {
                await window.craftbook.images.setPrimary(workId, dbPrimary.id)
              }
            }
          }
        }

        toast.success(lang === 'it' ? 'Opera aggiornata' : 'Work updated')

      } else {
        // ── Create new work ────────────────────────────────────────────────
        const newId = await window.craftbook.works.create(work, tags)

        if (images.length > 0) {
          const paths    = images.map(i => i.path)
          const uploaded = await window.craftbook.images.upload(newId, paths)

          // Set primary image if user selected one
          const primaryIdx = images.findIndex(i => i.is_primary === 1)
          if (primaryIdx > 0 && uploaded[primaryIdx]?.id) {
            // Index 0 is set as primary by default in upload,
            // override if user chose a different one
            await window.craftbook.images.setPrimary(newId, uploaded[primaryIdx].id)
          }
        }

        toast.success(lang === 'it' ? 'Opera creata' : 'Work created')
        await loadWorks()
        await loadStats()
        navigate(`/works/${newId}`)
        return
      }

      // Refresh store and navigate back
      await loadWorks()
      await loadStats()
      navigate(`/works/${id}`)

    } catch (err) {
      console.error('[WorkFormPage] Save error:', err)
      toast.error(lang === 'it' ? 'Errore nel salvataggio' : 'Save error')
      throw err  // re-throw so WorkForm shows loading=false
    }
  }

  // ── Loading skeleton ─────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div
          className="animate-spin rounded-full h-8 w-8 border-t-2"
          style={{ borderColor: 'var(--accent)' }}
        />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {/* Back */}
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

      <WorkForm
        initialWork={initialWork}
        onSave={handleSave}
        onCancel={() => navigate(-1)}
        isEdit={isEdit}
      />
    </div>
  )
}