import jsPDF from 'jspdf'
import QRCode from 'qrcode'
import { Work, ArtisanProfile } from '../types'
import { loadAndFixImage }      from './imageUtils'

// ─── Types ────────────────────────────────────────────────────────────────────
export type PrintTemplate = 'classico' | 'moderno' | 'compatto'

// ─── Label helpers ────────────────────────────────────────────────────────────
interface PdfSheetLabels {
  category:        string
  technique:       string
  condition:       string
  materials:       string
  dimensions:      string
  weight:          string
  description:     string
  inspiration:     string
  production:      string
  tradition:       string
  culturalMeaning: string
  gallery:         string
  qrLabel:         string
  certificate:     string
  edition:         string
  serial:          string
  maintenance:     string
  truncated:       string
  tags:            string
}

function getPDFLabels(lang: 'it' | 'en'): PdfSheetLabels {
  if (lang === 'en') {
    return {
      category:        'CATEGORY',
      technique:       'TECHNIQUE',
      condition:       'CONDITION',
      materials:       'MATERIALS',
      dimensions:      'DIMENSIONS',
      weight:          'WEIGHT',
      description:     'DESCRIPTION',
      inspiration:     'INSPIRATION',
      production:      'PRODUCTION PROCESS',
      tradition:       'CRAFT TRADITION',
      culturalMeaning: 'CULTURAL MEANING',
      gallery:         'GALLERY',
      qrLabel:         'QR sheet',
      certificate:     '✓ Certificate of authenticity',
      edition:         'Edition',
      serial:          'Serial no.',
      maintenance:     'MAINTENANCE',
      truncated:       '(continues in the original document)',
      tags:            'TAGS:',
    }
  }
  return {
    category:        'CATEGORIA',
    technique:       'TECNICA',
    condition:       'CONDIZIONE',
    materials:       'MATERIALI',
    dimensions:      'DIMENSIONI',
    weight:          'PESO',
    description:     'DESCRIZIONE',
    inspiration:     'ISPIRAZIONE',
    production:      'PROCESSO PRODUTTIVO',
    tradition:       'TRADIZIONE ARTIGIANALE',
    culturalMeaning: 'SIGNIFICATO CULTURALE',
    gallery:         'GALLERY',
    qrLabel:         'QR scheda',
    certificate:     '✓ Certificato di autenticità',
    edition:         'Edizione',
    serial:          'N° serie',
    maintenance:     'MANUTENZIONE',
    truncated:       '(continua nel documento originale)',
    tags:            'TAG:',
  }
}

/**
 * Traduce il campo availability dal valore salvato in DB
 * alla lingua corrente del PDF.
 * I valori in DB possono essere in italiano o inglese a seconda
 * di quando l'opera è stata creata.
 */
function translateAvailability(
  value: string | undefined | null,
  lang:  'it' | 'en'
): string {
  if (!value) return ''
  const v = value.toLowerCase().trim()
  const map: Record<string, { it: string; en: string }> = {
    'pezzo unico':           { it: 'PEZZO UNICO',           en: 'ONE OF A KIND'         },
    'serie limitata':        { it: 'SERIE LIMITATA',        en: 'LIMITED SERIES'        },
    'produzione continua':   { it: 'PRODUZIONE CONTINUA',   en: 'CONTINUOUS PRODUCTION' },
    'venduto':               { it: 'VENDUTO',               en: 'SOLD'                  },
    'riservato':             { it: 'RISERVATO',             en: 'RESERVED'              },
    'one of a kind':         { it: 'PEZZO UNICO',           en: 'ONE OF A KIND'         },
    'limited series':        { it: 'SERIE LIMITATA',        en: 'LIMITED SERIES'        },
    'continuous production': { it: 'PRODUZIONE CONTINUA',   en: 'CONTINUOUS PRODUCTION' },
    'sold':                  { it: 'VENDUTO',               en: 'SOLD'                  },
    'reserved':              { it: 'RISERVATO',             en: 'RESERVED'              },
    // Edge cases
    'limited edition':       { it: 'EDIZIONE LIMITATA',     en: 'LIMITED EDITION'       },
    'edizione limitata':     { it: 'EDIZIONE LIMITATA',     en: 'LIMITED EDITION'       },
    'prototipo':             { it: 'PROTOTIPO',             en: 'PROTOTYPE'             },
    'prototype':             { it: 'PROTOTIPO',             en: 'PROTOTYPE'             },
  }
  return map[v]?.[lang] ?? value.toUpperCase()
}

// ─── Save helper ──────────────────────────────────────────────────────────────
async function savePDF(
  pdf:  jsPDF,
  work: Work,
  lang: 'it' | 'en'
): Promise<void> {
  const slug = (work.sku ?? work.title ?? 'scheda')
    .replace(/[^a-zA-Z0-9\-_]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase()

  const filePath = await window.craftbook.export.showSaveDialog({
    defaultPath: `scheda-${slug}.pdf`,
    filters:     [{ name: 'PDF', extensions: ['pdf'] }],
  })
  if (!filePath) return

  const buf = pdf.output('arraybuffer')
  await window.craftbook.export.writeFile(filePath, buf)
  await window.craftbook.export.openFile(filePath)
}

// ─── Template: Classico (main export) ────────────────────────────────────────
export async function exportWorkPDF(
  work:     Work,
  profile?: ArtisanProfile,
  lang:     'it' | 'en' = 'it'
): Promise<void> {
  const L        = getPDFLabels(lang)
  const pdf      = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W        = 210
  const H        = 297
  const margin   = 15
  const contentW = W - margin * 2

  // ── Background ────────────────────────────────────────────────────────────
  pdf.setFillColor(248, 246, 242)
  pdf.rect(0, 0, W, H, 'F')

  // ── Header bar ────────────────────────────────────────────────────────────
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, 0, W, 45, 'F')

  let headerX = margin

  // Logo
  if (profile?.logo_path) {
    const logoB64 = await loadAndFixImage(profile.logo_path)
    if (logoB64) {
      try {
        const fmt = logoB64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        pdf.addImage(logoB64, fmt, margin, 8, 25, 25)
        headerX = margin + 30
      } catch (e) {
        console.warn('[PDF] Logo failed:', e)
      }
    }
  }

  // Artisan name
  if (profile?.name) {
    pdf.setFontSize(8)
    pdf.setTextColor(180, 160, 140)
    pdf.setFont('helvetica', 'normal')
    pdf.text(profile.name.toUpperCase(), headerX, 17)
    if (profile.specialization) {
      pdf.setFontSize(7)
      pdf.setTextColor(120, 113, 108)
      pdf.text(profile.specialization, headerX, 23)
    }
  }

  // SKU
  if (work.sku) {
    pdf.setFontSize(8)
    pdf.setTextColor(120, 113, 108)
    pdf.setFont('helvetica', 'normal')
    pdf.text(work.sku, W - margin, 17, { align: 'right' })
  }

  // Creation date
  if (work.creation_date) {
    pdf.setFontSize(7)
    pdf.setTextColor(100, 90, 80)
    pdf.text(work.creation_date, W - margin, 23, { align: 'right' })
  }

  // ── Main photo — EXIF-corrected ───────────────────────────────────────────
  const primaryImage = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]
  let imageEndY = 50

  if (primaryImage?.path) {
    const imgB64 = await loadAndFixImage(primaryImage.path)
    if (imgB64) {
      try {
        const fmt  = imgB64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        const imgX = margin
        const imgY = 50
        const imgW = 80
        const imgH = 80
        pdf.setFillColor(220, 215, 205)
        pdf.roundedRect(imgX - 1, imgY - 1, imgW + 2, imgH + 2, 3, 3, 'F')
        pdf.addImage(imgB64, fmt, imgX, imgY, imgW, imgH)
        imageEndY = imgY + imgH + 5
      } catch (e) {
        console.warn('[PDF] Main image failed:', e)
      }
    }
  }

  // ── Title & price ─────────────────────────────────────────────────────────
  const textX = margin + 85
  const textW = W - margin - 85 - margin

  pdf.setFontSize(20)
  pdf.setTextColor(28, 25, 23)
  pdf.setFont('helvetica', 'bold')
  const titleLines = pdf.splitTextToSize(work.title, textW)
  pdf.text(titleLines, textX, 58)

  let infoY = 58 + titleLines.length * 8

  // Price
  if (work.price != null) {
    pdf.setFontSize(16)
    pdf.setTextColor(201, 125, 58)
    pdf.setFont('helvetica', 'bold')
    pdf.text(
      `${work.currency || '€'} ${work.price.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB')}`,
      textX, infoY
    )
    infoY += 8
  }

  // Availability — TRANSLATED to current lang
  if (work.availability) {
    pdf.setFontSize(8)
    pdf.setTextColor(120, 113, 108)
    pdf.setFont('helvetica', 'normal')
    pdf.text(translateAvailability(work.availability, lang), textX, infoY)
    infoY += 6
  }

  // ── Quick data table — all labels localised ───────────────────────────────
  infoY += 4
  pdf.setFont('helvetica', 'normal')

  const quickInfo: [string, string | undefined | null][] = [
    [L.category,  work.category],
    [L.technique, work.technique],
    [L.condition, work.condition],
    [L.materials, work.materials],
  ]

  for (const [label, value] of quickInfo) {
    if (!value || infoY > 128) break
    pdf.setFontSize(7)
    pdf.setTextColor(120, 113, 108)
    pdf.text(label, textX, infoY)
    pdf.setFontSize(7.5)
    pdf.setTextColor(40, 35, 30)
    const val = pdf.splitTextToSize(value, textW - 30)
    pdf.text(val.slice(0, 2), textX + 28, infoY)
    infoY += val.length > 1 ? 9 : 5.5
  }

  // Dimensions
  const dims = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)
  if (dims.length > 0 && infoY < 128) {
    pdf.setFontSize(7)
    pdf.setTextColor(120, 113, 108)
    pdf.text(L.dimensions, textX, infoY)
    pdf.setFontSize(7.5)
    pdf.setTextColor(40, 35, 30)
    pdf.text(dims.join(' × ') + ' cm', textX + 28, infoY)
    infoY += 5.5
  }

  // Weight
  if (work.weight_kg && infoY < 128) {
    pdf.setFontSize(7)
    pdf.setTextColor(120, 113, 108)
    pdf.text(L.weight, textX, infoY)
    pdf.setFontSize(7.5)
    pdf.setTextColor(40, 35, 30)
    pdf.text(`${work.weight_kg} kg`, textX + 28, infoY)
    infoY += 5.5
  }

  // ── Divider ───────────────────────────────────────────────────────────────
  const divY = Math.max(imageEndY, infoY) + 6
  pdf.setDrawColor(201, 125, 58)
  pdf.setLineWidth(0.5)
  pdf.line(margin, divY, W - margin, divY)

  let y = divY + 8

  // ── Text section helper — with auto-pagination ────────────────────────────
  const addSection = (
    sectionTitle: string,
    text:         string | undefined | null,
    maxY:         number,
    lineHeight    = 4.5,
    fontSize      = 8.5,
    onNewPage?:   () => void
  ): boolean => {
    if (!text?.trim()) return false
    if (y > maxY - 20) {
      if (onNewPage) { pdf.addPage(); onNewPage(); y = 20 }
      else return false
    }

    // Section title
    pdf.setFontSize(9)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(28, 25, 23)
    pdf.text(sectionTitle, margin, y)
    y += 5.5

    const available  = maxY - y
    const linesAvail = Math.floor(available / lineHeight)
    if (linesAvail < 2) return false

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(fontSize)
    pdf.setTextColor(60, 55, 50)

    const allLines = pdf.splitTextToSize(text.trim(), contentW)

    // If more lines than fit, paginate
    let remaining = allLines
    while (remaining.length > 0) {
      const avail  = Math.floor((maxY - y) / lineHeight)
      if (avail <= 0) {
        if (onNewPage) {
          pdf.addPage()
          onNewPage()
          y = 20
          pdf.setFont('helvetica', 'normal')
          pdf.setFontSize(fontSize)
          pdf.setTextColor(60, 55, 50)
          continue
        }
        // Truncation indicator
        if (remaining.length > 0) {
          pdf.setFontSize(6.5)
          pdf.setTextColor(150, 140, 130)
          pdf.text(L.truncated, margin, y - 2)
        }
        break
      }
      const chunk = remaining.slice(0, avail)
      pdf.text(chunk, margin, y)
      y += chunk.length * lineHeight
      remaining = remaining.slice(avail)
    }

    y += 6
    return true
  }

  // ── New page callback ─────────────────────────────────────────────────────
  const onNewPage = () => {
    pdf.setFillColor(248, 246, 242)
    pdf.rect(0, 0, W, H, 'F')
    pdf.setFillColor(28, 25, 23)
    pdf.rect(0, 0, W, 8, 'F')
    pdf.setFontSize(6.5)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(200, 185, 165)
    if (work.sku) pdf.text(work.sku, W - margin, 5.5, { align: 'right' })
    pdf.setTextColor(255, 255, 255)
    pdf.text(work.title.substring(0, 45), margin, 5.5)
    drawFooterClassico(pdf, W, H, margin, profile)
  }

  const maxBodyY = H - 55

  // ── ALL text sections — localised titles, with pagination ─────────────────
  addSection(L.description,     work.narrative_description, maxBodyY, 4.5, 8.5, onNewPage)
  addSection(L.inspiration,     work.inspiration,           maxBodyY, 4.5, 8.5, onNewPage)
  addSection(L.production,      work.production_process,    maxBodyY, 4.5, 8.5, onNewPage)
  addSection(L.tradition,       work.craft_tradition,       maxBodyY, 4.5, 8.5, onNewPage)
  addSection(L.culturalMeaning, work.cultural_meaning,      maxBodyY, 4.5, 8.5, onNewPage)
  addSection(L.maintenance,     work.care_instructions,     maxBodyY, 4.2, 8,   onNewPage)

  // ── Tags ──────────────────────────────────────────────────────────────────
  if (work.tags?.length && y < H - 38) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(120, 113, 108)
    const tagStr   = `${L.tags} ${work.tags.map(t => `#${t}`).join('  ')}`
    const tagLines = pdf.splitTextToSize(tagStr, contentW)
    pdf.text(tagLines.slice(0, 2), margin, y)
    y += tagLines.length * 4 + 4
  }

  // ── Authenticity — localised labels ───────────────────────────────────────
  if (y < H - 35) {
    const authItems = [
      work.certificate     && L.certificate,
      work.edition_limited && `${L.edition}: ${work.edition_limited}`,
      work.serial_number   && `${L.serial}: ${work.serial_number}`,
    ].filter(Boolean) as string[]

    for (const item of authItems) {
      if (y > H - 35) break
      pdf.setFontSize(7)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 110, 108)
      pdf.text(item, margin, y)
      y += 4.5
    }
  }

  // ── Gallery thumbnails — EXIF-corrected ───────────────────────────────────
  const otherImages = (work.images ?? [])
    .filter(i => i.is_primary !== 1)
    .slice(0, 5)

  if (otherImages.length > 0 && y < H - 38) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(120, 113, 108)
    pdf.text(L.gallery, margin, y)
    y += 4

    let thumbX = margin
    for (const img of otherImages) {
      if (!img.path) continue
      const thumbB64 = await loadAndFixImage(img.path)
      if (thumbB64) {
        try {
          const fmt = thumbB64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
          pdf.addImage(thumbB64, fmt, thumbX, y, 22, 22)
        } catch {}
        thumbX += 25
      }
    }
    y += 26
  }

  // ── QR Code ───────────────────────────────────────────────────────────────
  try {
    const qrDataUrl = await QRCode.toDataURL(
      `craftbook://work/${work.id ?? work.sku}`,
      { width: 80, margin: 1, color: { dark: '#1c1917', light: '#fdf8f3' } }
    )
    pdf.addImage(qrDataUrl, 'PNG', W - margin - 22, H - 44, 22, 22)
    pdf.setFontSize(6)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(120, 113, 108)
    pdf.text(L.qrLabel, W - margin - 11, H - 20, { align: 'center' })
  } catch {}

  // ── Footer ────────────────────────────────────────────────────────────────
  drawFooterClassico(pdf, W, H, margin, profile)

  await savePDF(pdf, work, lang)
}

function drawFooterClassico(
  pdf:     jsPDF,
  W:       number,
  H:       number,
  margin:  number,
  profile: ArtisanProfile | undefined
): void {
  const footerH = 18
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, H - footerH, W, footerH, 'F')
  pdf.setFontSize(7)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(100, 90, 80)
  if (profile?.signature_text) {
    const sl = pdf.splitTextToSize(profile.signature_text, W - margin * 2 - 35)
    if (sl[0]) pdf.text(sl[0], margin, H - footerH + 6)
  }
  if (profile?.email)   pdf.text(profile.email,   margin,     H - 5)
  if (profile?.phone)   pdf.text(profile.phone,   W / 2,      H - 5, { align: 'center' })
  if (profile?.website) pdf.text(profile.website, W - margin, H - 5, { align: 'right'  })
}

// ─── Template: Moderno ────────────────────────────────────────────────────────
async function exportWorkPDFModerno(
  work:     Work,
  profile?: ArtisanProfile,
  lang:     'it' | 'en' = 'it'
): Promise<void> {
  const L   = getPDFLabels(lang)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210, H = 297, M = 14

  // Background
  pdf.setFillColor(248, 246, 242)
  pdf.rect(0, 0, W, H, 'F')

  // Hero image — full width top
  const primary = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]
  const imgPath = primary?.path ?? (work as any).primary_image

  if (imgPath) {
    const b64 = await loadAndFixImage(imgPath)
    if (b64) {
      try {
        const fmt = b64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        pdf.addImage(b64, fmt, 0, 0, W, 90)
      } catch {}
    }
  }

  // Dark overlay on hero
  pdf.setFillColor(28, 25, 23)
  try { pdf.setGState(new (pdf as any).GState({ opacity: 0.45 })) } catch {}
  pdf.rect(0, 0, W, 90, 'F')
  try { pdf.setGState(new (pdf as any).GState({ opacity: 1.0 })) } catch {}

  // Title + SKU + price on hero
  pdf.setFontSize(22)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(255, 255, 255)
  const titleLines = pdf.splitTextToSize(work.title, W - M * 2)
  pdf.text(titleLines, M, 60)

  if (work.sku) {
    pdf.setFontSize(8)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(200, 185, 165)
    pdf.text(work.sku, M, 72)
  }
  if (work.price != null) {
    pdf.setFontSize(14)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(255, 200, 120)
    pdf.text(
      `${work.currency ?? '€'} ${work.price.toLocaleString()}`,
      W - M, 72, { align: 'right' }
    )
  }

  let y = 100

  // Availability — translated
  if (work.availability) {
    pdf.setFontSize(8)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(130, 120, 110)
    pdf.text(translateAvailability(work.availability, lang), M, y)
    y += 7
  }

  // Data grid — 2 columns
  const leftCol  = M
  const rightCol = W / 2 + 2
  const colW     = W / 2 - M - 2
  const dimArr   = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)

  const dataRows: [string, string | undefined | null][] = [
    [L.category,  work.category],
    [L.technique, work.technique],
    [L.materials, work.materials],
    [L.condition, work.condition],
    [L.dimensions, dimArr.length ? dimArr.join(' × ') + ' cm' : undefined],
    [L.weight,    work.weight_kg ? `${work.weight_kg} kg` : undefined],
  ].filter(([, v]) => !!v) as [string, string][]

  let leftY  = y
  let rightY = y

  dataRows.forEach(([label, value], i) => {
    const col = i % 2 === 0 ? leftCol : rightCol
    const ref = i % 2 === 0 ? leftY   : rightY

    pdf.setFontSize(6.5)
    pdf.setTextColor(130, 120, 110)
    pdf.setFont('helvetica', 'normal')
    pdf.text(label, col, ref)
    pdf.setFontSize(8)
    pdf.setTextColor(40, 35, 30)
    const vl = pdf.splitTextToSize(value, colW)
    pdf.text(vl.slice(0, 2), col, ref + 4.5)

    if (i % 2 === 0) leftY  += vl.length > 1 ? 14 : 10
    else              rightY += vl.length > 1 ? 14 : 10
  })

  y = Math.max(leftY, rightY) + 4

  // Divider
  pdf.setDrawColor(180, 170, 155)
  pdf.setLineWidth(0.3)
  pdf.line(M, y, W - M, y)
  y += 7

  // Text sections — all localised
  const addModSection = (title: string, text: string | undefined | null) => {
    if (!text?.trim() || y > H - 50) return
    pdf.setFontSize(8.5)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(28, 25, 23)
    pdf.text(title, M, y)
    y += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8.5)
    pdf.setTextColor(65, 60, 55)
    const dl   = pdf.splitTextToSize(text.trim(), W - M * 2)
    const maxD = Math.max(2, Math.floor((H - 55 - y) / (8.5 * 0.38 + 0.4)))
    pdf.text(dl.slice(0, maxD), M, y)
    y += Math.min(dl.length, maxD) * (8.5 * 0.38 + 0.4) + 5
  }

  addModSection(L.description,     work.narrative_description)
  addModSection(L.inspiration,     work.inspiration)
  addModSection(L.production,      work.production_process)
  addModSection(L.tradition,       work.craft_tradition)
  addModSection(L.culturalMeaning, work.cultural_meaning)

  // Tags
  if (work.tags?.length && y < H - 40) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(130, 120, 110)
    pdf.text(work.tags.slice(0, 10).map(t => `#${t}`).join('  '), M, y)
    y += 6
  }

  // Auth items
  const authMod: string[] = []
  if (work.certificate)     authMod.push(L.certificate)
  if (work.edition_limited) authMod.push(`${L.edition}: ${work.edition_limited}`)
  if (work.serial_number)   authMod.push(`${L.serial}: ${work.serial_number}`)
  for (const item of authMod) {
    if (y > H - 38) break
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(100, 110, 108)
    pdf.text(item, M, y)
    y += 4.5
  }

  // QR
  try {
    const qr = await QRCode.toDataURL(`craftbook://work/${work.id ?? work.sku}`, {
      width: 60, margin: 1, color: { dark: '#1c1917', light: '#fdf8f3' },
    })
    pdf.addImage(qr, 'PNG', W - M - 20, H - 34, 20, 20)
    pdf.setFontSize(6)
    pdf.setTextColor(130, 120, 110)
    pdf.text(L.qrLabel, W - M - 10, H - 13, { align: 'center' })
  } catch {}

  // Footer
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, H - 16, W, 16, 'F')
  pdf.setFontSize(7)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(180, 165, 150)
  if (profile?.name)    pdf.text(profile.name,    M,     H - 9)
  if (profile?.email)   pdf.text(profile.email,   M,     H - 4)
  if (profile?.website) pdf.text(profile.website, W - M, H - 6, { align: 'right' })

  await savePDF(pdf, work, lang)
}

// ─── Template: Compatto ───────────────────────────────────────────────────────
async function exportWorkPDFCompatto(
  work:     Work,
  profile?: ArtisanProfile,
  lang:     'it' | 'en' = 'it'
): Promise<void> {
  const L   = getPDFLabels(lang)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210, H = 297, M = 12

  pdf.setFillColor(250, 248, 244)
  pdf.rect(0, 0, W, H, 'F')

  // Compact header
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, 0, W, 14, 'F')
  pdf.setFontSize(9)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(255, 255, 255)
  pdf.text(work.title.substring(0, 50), M, 9)
  if (work.sku) {
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.5)
    pdf.setTextColor(170, 155, 135)
    pdf.text(work.sku, W - M, 9, { align: 'right' })
  }

  // Two-column layout
  const col1X = M
  const col2X = W / 2 + 4
  const colW  = W / 2 - M - 4

  // Left: image (EXIF-corrected)
  const primary = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]
  const imgPath = primary?.path ?? (work as any).primary_image
  if (imgPath) {
    const b64 = await loadAndFixImage(imgPath)
    if (b64) {
      try {
        const fmt = b64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        pdf.addImage(b64, fmt, col1X, 18, colW, colW)
      } catch {}
    }
  }

  // Thumbnails under main image
  const others = (work.images ?? []).filter(i => i.is_primary !== 1).slice(0, 3)
  let thumbX = col1X
  const thumbY = 18 + colW + 3
  const thumbS = (colW - 4) / 3
  for (const img of others) {
    if (!img.path) continue
    const b64 = await loadAndFixImage(img.path)
    if (b64) {
      try {
        const fmt = b64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        pdf.addImage(b64, fmt, thumbX, thumbY, thumbS, thumbS)
        thumbX += thumbS + 2
      } catch {}
    }
  }

  // Right column: data
  let ry = 20

  if (work.price != null) {
    pdf.setFontSize(13)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(180, 100, 40)
    pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString()}`, col2X, ry)
    ry += 8
  }

  // Availability — translated
  if (work.availability) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(130, 120, 110)
    pdf.text(translateAvailability(work.availability, lang), col2X, ry)
    ry += 6
  }

  ry += 2
  const dimArr = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)
  const compactRows: [string, string | undefined | null][] = [
    [L.category,   work.category],
    [L.technique,  work.technique],
    [L.materials,  work.materials],
    [L.condition,  work.condition],
    [L.dimensions, dimArr.length ? dimArr.join(' × ') + ' cm' : undefined],
    [L.weight,     work.weight_kg ? `${work.weight_kg} kg` : undefined],
  ]

  for (const [label, value] of compactRows) {
    if (!value || ry > 140) break
    pdf.setFontSize(6.5)
    pdf.setTextColor(130, 120, 110)
    pdf.setFont('helvetica', 'normal')
    pdf.text(label, col2X, ry)
    pdf.setFontSize(8)
    pdf.setTextColor(40, 35, 30)
    const vl = pdf.splitTextToSize(value, colW - 22)
    pdf.text(vl.slice(0, 2), col2X + 22, ry)
    ry += vl.length > 1 ? 8 : 5.5
  }

  // Divider
  const divY = Math.max(18 + colW + (others.length ? thumbS + 8 : 5), ry + 5)
  pdf.setDrawColor(180, 170, 155)
  pdf.setLineWidth(0.3)
  pdf.line(M, divY, W - M, divY)

  let bodyY = divY + 6
  const tW  = W - M * 2

  // Text sections — all 5 localised
  const addCompSection = (title: string, text: string | undefined | null) => {
    if (!text?.trim() || bodyY > H - 50) return
    pdf.setFontSize(8)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(28, 25, 23)
    pdf.text(title, M, bodyY)
    bodyY += 5
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(65, 60, 55)
    const lines = pdf.splitTextToSize(text.trim(), tW)
    const maxL  = Math.max(2, Math.floor((H - 50 - bodyY) / (8 * 0.38 + 0.4)))
    pdf.text(lines.slice(0, maxL), M, bodyY)
    bodyY += Math.min(lines.length, maxL) * (8 * 0.38 + 0.4) + 4
  }

  addCompSection(L.description,     work.narrative_description)
  addCompSection(L.inspiration,     work.inspiration)
  addCompSection(L.production,      work.production_process)
  addCompSection(L.tradition,       work.craft_tradition)
  addCompSection(L.culturalMeaning, work.cultural_meaning)

  // Tags
  if (work.tags?.length && bodyY < H - 38) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(130, 120, 110)
    pdf.text(work.tags.slice(0, 12).map(t => `#${t}`).join('  '), M, bodyY)
    bodyY += 5
  }

  // Auth items
  const authComp: string[] = []
  if (work.certificate)     authComp.push(L.certificate)
  if (work.edition_limited) authComp.push(`${L.edition}: ${work.edition_limited}`)
  if (work.serial_number)   authComp.push(`${L.serial}: ${work.serial_number}`)
  for (const item of authComp) {
    if (bodyY > H - 32) break
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(100, 110, 108)
    pdf.text(item, M, bodyY)
    bodyY += 4.5
  }

  // QR
  try {
    const qr = await QRCode.toDataURL(`craftbook://work/${work.id ?? work.sku}`, {
      width: 60, margin: 1, color: { dark: '#1c1917', light: '#fdf8f3' },
    })
    pdf.addImage(qr, 'PNG', W - M - 20, H - 34, 20, 20)
    pdf.setFontSize(6)
    pdf.setTextColor(130, 120, 110)
    pdf.text(L.qrLabel, W - M - 10, H - 12, { align: 'center' })
  } catch {}

  // Footer
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, H - 14, W, 14, 'F')
  pdf.setFontSize(6.5)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(180, 165, 150)
  if (profile?.name)    pdf.text(profile.name,    M,     H - 8)
  if (profile?.email)   pdf.text(profile.email,   M,     H - 3.5)
  if (profile?.phone)   pdf.text(profile.phone,   W / 2, H - 5.5, { align: 'center' })
  if (profile?.website) pdf.text(profile.website, W - M, H - 5.5, { align: 'right'  })

  await savePDF(pdf, work, lang)
}

// ─── Template dispatcher ──────────────────────────────────────────────────────
export async function exportWorkPDFWithTemplate(
  work:     Work,
  profile?: ArtisanProfile,
  template: PrintTemplate = 'classico',
  lang:     'it' | 'en'  = 'it'
): Promise<void> {
  switch (template) {
    case 'moderno':  return exportWorkPDFModerno(work, profile, lang)
    case 'compatto': return exportWorkPDFCompatto(work, profile, lang)
    default:         return exportWorkPDF(work, profile, lang)
  }
}