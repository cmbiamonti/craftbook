import jsPDF from 'jspdf'
import QRCode from 'qrcode'
import { Work, ArtisanProfile } from '../types'
import { loadAndFixImage } from './imageUtils'

// ─── Types ────────────────────────────────────────────────────────────────────
interface CatalogExportOptions {
  title:         string
  works:         Work[]
  coverColor:    string
  layout:        string
  includePrices: boolean
  includeQR:     boolean
  includeIndex:  boolean
  profile?:      ArtisanProfile
  lang?:         'it' | 'en'
}

// ─── Localised labels ─────────────────────────────────────────────────────────
interface PdfLabels {
  workSingular:    string
  workPlural:      string
  index:           string
  description:     string
  inspiration:     string
  production:      string
  craftTradition:  string
  culturalMeaning: string
  gallery:         string
  category:        string
  technique:       string
  materials:       string
  condition:       string
  dimensions:      string
  weight:          string
  edition:         string
  serial:          string
  certificate:     string
  tags:            string
  qrLabel:         string
}

function getLabels(lang: 'it' | 'en'): PdfLabels {
  if (lang === 'en') {
    return {
      workSingular:    'work selected',
      workPlural:      'works selected',
      index:           'INDEX',
      description:     'DESCRIPTION',
      inspiration:     'INSPIRATION',
      production:      'PRODUCTION PROCESS',
      craftTradition:  'CRAFT TRADITION',
      culturalMeaning: 'CULTURAL MEANING',
      gallery:         'GALLERY',
      category:        'CATEGORY',
      technique:       'TECHNIQUE',
      materials:       'MATERIALS',
      condition:       'CONDITION',
      dimensions:      'DIMENSIONS',
      weight:          'WEIGHT',
      edition:         'EDITION',
      serial:          'SERIAL NO.',
      certificate:     '✓ Certificate of authenticity',
      tags:            'TAGS:',
      qrLabel:         'QR sheet',
    }
  }
  return {
    workSingular:    'opera selezionata',
    workPlural:      'opere selezionate',
    index:           'INDICE',
    description:     'DESCRIZIONE',
    inspiration:     'ISPIRAZIONE',
    production:      'PROCESSO PRODUTTIVO',
    craftTradition:  'TRADIZIONE ARTIGIANALE',
    culturalMeaning: 'SIGNIFICATO CULTURALE',
    gallery:         'GALLERY',
    category:        'CATEGORIA',
    technique:       'TECNICA',
    materials:       'MATERIALI',
    condition:       'CONDIZIONE',
    dimensions:      'DIMENSIONI',
    weight:          'PESO',
    edition:         'EDIZIONE',
    serial:          'N° SERIE',
    certificate:     '✓ Certificato di autenticità',
    tags:            'TAG:',
    qrLabel:         'QR scheda',
  }
}

/**
 * Translates availability value from DB to PDF display language.
 * Handles both Italian and English stored values.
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
    'limited edition':       { it: 'EDIZIONE LIMITATA',     en: 'LIMITED EDITION'       },
    'edizione limitata':     { it: 'EDIZIONE LIMITATA',     en: 'LIMITED EDITION'       },
    'prototipo':             { it: 'PROTOTIPO',             en: 'PROTOTYPE'             },
    'prototype':             { it: 'PROTOTIPO',             en: 'PROTOTYPE'             },
  }
  return map[v]?.[lang] ?? value.toUpperCase()
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full  = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean
  const num = parseInt(full, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function shadeRgb(
  rgb:    [number, number, number],
  amount: number
): [number, number, number] {
  return [
    Math.min(255, Math.max(0, rgb[0] + amount)),
    Math.min(255, Math.max(0, rgb[1] + amount)),
    Math.min(255, Math.max(0, rgb[2] + amount)),
  ]
}

async function addImage(
  pdf:        jsPDF,
  filePath:   string | null | undefined,
  x:          number,
  y:          number,
  w:          number,
  h:          number,
  placeholder = true
): Promise<boolean> {
  const b64 = await loadAndFixImage(filePath)

  if (b64) {
    try {
      const fmt = b64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
      pdf.addImage(b64, fmt, x, y, w, h)
      return true
    } catch (err) {
      console.warn('[PDF] addImage failed:', err)
    }
  }

  if (placeholder) {
    pdf.setFillColor(220, 215, 205)
    pdf.roundedRect(x, y, w, h, 2, 2, 'F')
    pdf.setFontSize(10)
    pdf.setTextColor(160, 150, 140)
    pdf.text('🏺', x + w / 2, y + h / 2 + 2, { align: 'center' })
  }

  return false
}

async function generateQR(text: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(text, {
      width: 80, margin: 1,
      color: { dark: '#1c1917', light: '#fdf8f3' },
    })
  } catch { return null }
}

function drawWrappedText(
  pdf:      jsPDF,
  text:     string,
  x:        number,
  y:        number,
  maxW:     number,
  fontSize: number,
  color:    [number, number, number],
  bold      = false,
  maxLines  = 999
): number {
  if (!text?.trim()) return 0
  pdf.setFontSize(fontSize)
  pdf.setTextColor(...color)
  pdf.setFont('helvetica', bold ? 'bold' : 'normal')
  const allLines    = pdf.splitTextToSize(text.trim(), maxW)
  const rendered    = allLines.slice(0, maxLines)
  const lineHeightM = fontSize * 0.38
  if (rendered.length > 0) pdf.text(rendered, x, y)
  return rendered.length * lineHeightM
}

function drawFooter(
  pdf:     jsPDF,
  W:       number,
  H:       number,
  profile: ArtisanProfile | undefined,
  bgRgb:   [number, number, number]
): void {
  const fh = 14
  pdf.setFillColor(...bgRgb)
  pdf.rect(0, H - fh, W, fh, 'F')
  pdf.setFontSize(6.5)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(180, 165, 150)
  const m = 12
  if (profile?.name)    pdf.text(profile.name,    m,     H - 5.5)
  if (profile?.email)   pdf.text(profile.email,   m,     H - 2)
  if (profile?.phone)   pdf.text(profile.phone,   W / 2, H - 3.5, { align: 'center' })
  if (profile?.website) pdf.text(profile.website, W - m, H - 3.5, { align: 'right'  })
}

function drawHeader(
  pdf:       jsPDF,
  W:         number,
  title:     string,
  sku:       string | undefined,
  accentRgb: [number, number, number]
): void {
  pdf.setFillColor(...accentRgb)
  pdf.rect(0, 0, W, 9, 'F')
  pdf.setFontSize(7)
  pdf.setTextColor(255, 255, 255)
  pdf.setFont('helvetica', 'normal')
  pdf.text(title.toUpperCase().substring(0, 55), 12, 6)
  if (sku) pdf.text(sku, W - 12, 6, { align: 'right' })
}

async function drawSection(
  pdf:        jsPDF,
  title:      string,
  text:       string | undefined | null,
  x:          number,
  y:          number,
  maxW:       number,
  maxY:       number,
  fontSize:   number,
  titleColor: [number, number, number],
  textColor:  [number, number, number],
  onNewPage?: (pdf: jsPDF) => void
): Promise<number> {
  if (!text?.trim()) return y

  const lineH  = fontSize * 0.38 + 0.5
  const titleH = 9

  if (y + titleH + lineH * 3 > maxY) {
    if (onNewPage) { pdf.addPage(); onNewPage(pdf); y = 20 }
    else return y
  }

  pdf.setFontSize(8.5)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(...titleColor)
  pdf.text(title, x, y)
  y += titleH

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(fontSize)
  pdf.setTextColor(...textColor)

  const allLines = pdf.splitTextToSize(text.trim(), maxW)

  for (let i = 0; i < allLines.length; ) {
    const available   = maxY - y
    const linesInPage = Math.floor(available / lineH)

    if (linesInPage <= 0) {
      if (onNewPage) {
        pdf.addPage()
        onNewPage(pdf)
        y = 20
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(fontSize)
        pdf.setTextColor(...textColor)
        continue
      } else { break }
    }

    const chunk = allLines.slice(i, i + linesInPage)
    pdf.text(chunk, x, y)
    y += chunk.length * lineH
    i += linesInPage
  }

  return y + 5
}

// ─── Layout: 1 work per page ──────────────────────────────────────────────────
async function buildOnePerPage(
  pdf:       jsPDF,
  works:     Work[],
  options:   CatalogExportOptions,
  accentRgb: [number, number, number],
  darkRgb:   [number, number, number],
  L:         PdfLabels
): Promise<void> {
  const { title, includePrices, includeQR, profile, lang = 'it' } = options
  const W       = 210
  const H       = 297
  const margin  = 12
  const footerH = 14
  const maxY    = H - footerH - 5

  for (const work of works) {
    pdf.addPage()
    pdf.setFillColor(250, 248, 244)
    pdf.rect(0, 0, W, H, 'F')
    drawHeader(pdf, W, title, work.sku, accentRgb)

    const onNewPage = (p: jsPDF) => {
      p.setFillColor(250, 248, 244)
      p.rect(0, 0, W, H, 'F')
      drawHeader(p, W, title, work.sku, accentRgb)
      drawFooter(p, W, H, profile, darkRgb)
    }

    // Image
    const primary = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]
    const imgPath = primary?.path ?? (work as any).primary_image
    const imgX = margin, imgY = 13, imgW = 78, imgH = 78

    pdf.setFillColor(230, 225, 215)
    pdf.roundedRect(imgX - 1, imgY - 1, imgW + 2, imgH + 2, 3, 3, 'F')
    await addImage(pdf, imgPath, imgX, imgY, imgW, imgH)

    // Right column
    const infoX = imgX + imgW + 7
    const infoW = W - infoX - margin
    let iy = 20

    // Title
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(28, 25, 23)
    const tLines = pdf.splitTextToSize(work.title, infoW)
    pdf.text(tLines.slice(0, 3), infoX, iy)
    iy += Math.min(tLines.length, 3) * 6.5 + 2

    // Price
    if (includePrices && work.price != null) {
      pdf.setFontSize(13)
      pdf.setTextColor(...accentRgb)
      pdf.setFont('helvetica', 'bold')
      pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString()}`, infoX, iy)
      iy += 8
    }

    // Availability — TRANSLATED
    if (work.availability) {
      pdf.setFontSize(7)
      pdf.setTextColor(130, 120, 110)
      pdf.setFont('helvetica', 'normal')
      pdf.text(translateAvailability(work.availability, lang), infoX, iy)
      iy += 5.5
    }

    // Quick data rows — all localised
    iy += 2
    const quickRows: Array<[string, string | undefined | null]> = [
      [L.category,   work.category],
      [L.technique,  work.technique],
      [L.materials,  work.materials],
      [L.condition,  work.condition],
      [L.dimensions, (() => {
        const dims = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)
        return dims.length ? dims.join(' × ') + ' cm' : undefined
      })()],
      [L.weight, work.weight_kg ? `${work.weight_kg} kg` : undefined],
    ]

    for (const [label, value] of quickRows) {
      if (!value || iy > imgY + imgH + 2) break
      pdf.setFontSize(6.5)
      pdf.setTextColor(130, 120, 110)
      pdf.setFont('helvetica', 'normal')
      pdf.text(label, infoX, iy)
      pdf.setFontSize(7.5)
      pdf.setTextColor(40, 35, 30)
      const vl = pdf.splitTextToSize(value, infoW - 24)
      pdf.text(vl.slice(0, 2), infoX + 22, iy)
      iy += vl.length > 1 ? 7.5 : 5
    }

    // Divider
    const divY = Math.max(imgY + imgH + 5, iy + 4)
    pdf.setDrawColor(...accentRgb)
    pdf.setLineWidth(0.4)
    pdf.line(margin, divY, W - margin, divY)

    let bodyY = divY + 7
    const textW = W - margin * 2

    // ALL text sections — localised titles
    bodyY = await drawSection(
      pdf, L.description, work.narrative_description,
      margin, bodyY, textW, maxY, 8.5, [28, 25, 23], [65, 60, 55], onNewPage
    )
    bodyY = await drawSection(
      pdf, L.inspiration, work.inspiration,
      margin, bodyY, textW, maxY, 8.5, [28, 25, 23], [65, 60, 55], onNewPage
    )
    bodyY = await drawSection(
      pdf, L.production, work.production_process,
      margin, bodyY, textW, maxY, 8.5, [28, 25, 23], [65, 60, 55], onNewPage
    )
    bodyY = await drawSection(
      pdf, L.craftTradition, work.craft_tradition,
      margin, bodyY, textW, maxY, 8.5, [28, 25, 23], [65, 60, 55], onNewPage
    )
    bodyY = await drawSection(
      pdf, L.culturalMeaning, work.cultural_meaning,
      margin, bodyY, textW, maxY, 8.5, [28, 25, 23], [65, 60, 55], onNewPage
    )

    // Tags
    if (work.tags?.length && bodyY < maxY - 6) {
      pdf.setFontSize(7)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(130, 120, 110)
      const tagLines = pdf.splitTextToSize(
        `${L.tags} ${work.tags.slice(0, 12).map(t => `#${t}`).join('  ')}`, textW
      )
      pdf.text(tagLines.slice(0, 2), margin, bodyY)
      bodyY += tagLines.length * 3.8 + 4
    }

    // Authenticity — localised
    const authItems: string[] = []
    if (work.certificate)     authItems.push(L.certificate)
    if (work.edition_limited) authItems.push(`${L.edition}: ${work.edition_limited}`)
    if (work.serial_number)   authItems.push(`${L.serial}: ${work.serial_number}`)

    for (const item of authItems) {
      if (bodyY > maxY - 6) break
      pdf.setFontSize(7)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 110, 108)
      pdf.text(item, margin, bodyY)
      bodyY += 4.5
    }

    // Gallery — EXIF-corrected
    const otherImgs = (work.images ?? []).filter(i => i.is_primary !== 1).slice(0, 5)
    if (otherImgs.length > 0 && bodyY < maxY - 30) {
      pdf.setFontSize(7)
      pdf.setTextColor(130, 120, 110)
      pdf.text(L.gallery, margin, bodyY)
      bodyY += 4
      let tx = margin
      for (const img of otherImgs) {
        if (!img.path) continue
        await addImage(pdf, img.path, tx, bodyY, 22, 22, false)
        tx += 25
      }
    }

    // QR
    if (includeQR) {
      const qr = await generateQR(`craftbook://work/${work.id ?? work.sku}`)
      if (qr) {
        pdf.addImage(qr, 'PNG', W - margin - 22, H - footerH - 26, 22, 22)
        pdf.setFontSize(6)
        pdf.setTextColor(130, 120, 110)
        pdf.text(L.qrLabel, W - margin - 11, H - footerH - 2, { align: 'center' })
      }
    }

    drawFooter(pdf, W, H, profile, darkRgb)
  }
}

// ─── Layout: 2 works per page ─────────────────────────────────────────────────
async function buildTwoPerPage(
  pdf:       jsPDF,
  works:     Work[],
  options:   CatalogExportOptions,
  accentRgb: [number, number, number],
  darkRgb:   [number, number, number],
  L:         PdfLabels
): Promise<void> {
  const { title, includePrices, includeQR, profile, lang = 'it' } = options
  const W       = 210
  const H       = 297
  const margin  = 10
  const footerH = 14
  const maxY    = H - footerH - 4
  const colW    = (W - margin * 3) / 2
  const cols    = [{ x: margin }, { x: margin * 2 + colW }]

  for (let i = 0; i < works.length; i += 2) {
    pdf.addPage()
    pdf.setFillColor(250, 248, 244)
    pdf.rect(0, 0, W, H, 'F')
    drawHeader(pdf, W, title, undefined, accentRgb)

    pdf.setDrawColor(210, 200, 185)
    pdf.setLineWidth(0.25)
    pdf.line(W / 2, 12, W / 2, H - footerH)

    for (let c = 0; c < 2; c++) {
      const work = works[i + c]
      if (!work) continue

      const cx = cols[c].x
      let   cy = 14

      // Image — EXIF-corrected
      const primary = work.images?.find(img => img.is_primary === 1) ?? work.images?.[0]
      const imgPath = primary?.path ?? (work as any).primary_image
      const imgH    = colW * 0.70

      pdf.setFillColor(230, 225, 215)
      pdf.roundedRect(cx - 0.5, cy - 0.5, colW + 1, imgH + 1, 2, 2, 'F')
      await addImage(pdf, imgPath, cx, cy, colW, imgH)
      cy += imgH + 5

      // Title
      pdf.setFontSize(11)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(28, 25, 23)
      const tl = pdf.splitTextToSize(work.title, colW)
      pdf.text(tl.slice(0, 2), cx, cy)
      cy += Math.min(tl.length, 2) * 5 + 2

      // Price
      if (includePrices && work.price != null) {
        pdf.setFontSize(10)
        pdf.setTextColor(...accentRgb)
        pdf.setFont('helvetica', 'bold')
        pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString()}`, cx, cy)
        cy += 7
      }

      // Availability — TRANSLATED
      if (work.availability) {
        pdf.setFontSize(6.5)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(130, 120, 110)
        pdf.text(translateAvailability(work.availability, lang), cx, cy)
        cy += 5
      }

      // Data rows — localised labels
      pdf.setFont('helvetica', 'normal')
      const rows2: Array<[string, string | undefined | null]> = [
        [L.category,  work.category],
        [L.technique, work.technique],
      ]
      for (const [label, value] of rows2) {
        if (!value || cy > maxY - 30) continue
        pdf.setFontSize(6)
        pdf.setTextColor(130, 120, 110)
        pdf.text(label, cx, cy)
        pdf.setFontSize(7.5)
        pdf.setTextColor(90, 85, 80)
        const h = drawWrappedText(pdf, value, cx + 20, cy, colW - 20, 7.5, [90, 85, 80], false, 1)
        cy += Math.max(h, 4) + 2
      }

      // Materials
      if (work.materials && cy < maxY - 30) {
        const h = drawWrappedText(pdf, work.materials, cx, cy, colW, 7, [110, 105, 100], false, 2)
        cy += h + 3
      }

      // Description — adaptive
      if (work.narrative_description && cy < maxY - 20) {
        const availLines = Math.floor((maxY - 20 - cy) / (7 * 0.38 + 0.5))
        if (availLines >= 3) {
          const descLines = pdf.splitTextToSize(work.narrative_description.trim(), colW)
          const toShow    = descLines.slice(0, availLines)
          pdf.setFontSize(7)
          pdf.setFont('helvetica', 'normal')
          pdf.setTextColor(100, 95, 90)
          pdf.text(toShow, cx, cy)
          cy += toShow.length * (7 * 0.38 + 0.5) + 3
          if (descLines.length > toShow.length) {
            pdf.setFontSize(6)
            pdf.setTextColor(150, 140, 130)
            pdf.text('…', cx + colW - 5, cy - 4, { align: 'right' })
          }
        }
      }

      // Tags
      if (work.tags?.length && cy < maxY - 12) {
        pdf.setFontSize(6.5)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(140, 130, 120)
        const tagStr   = work.tags.slice(0, 5).map(t => `#${t}`).join('  ')
        const tagLines = pdf.splitTextToSize(tagStr, colW)
        pdf.text(tagLines.slice(0, 2), cx, cy)
        cy += Math.min(tagLines.length, 2) * 3.5 + 3
      }

      // QR
      if (includeQR && cy < maxY - 18) {
        const qr = await generateQR(`craftbook://work/${work.id ?? work.sku}`)
        if (qr) {
          pdf.addImage(qr, 'PNG', cx + colW - 16, cy, 15, 15)
        }
      }
    }

    drawFooter(pdf, W, H, profile, darkRgb)
  }
}

// ─── Layout: compact 4 per page ───────────────────────────────────────────────
async function buildCompact(
  pdf:       jsPDF,
  works:     Work[],
  options:   CatalogExportOptions,
  accentRgb: [number, number, number],
  darkRgb:   [number, number, number],
  L:         PdfLabels
): Promise<void> {
  const { title, includePrices, profile, lang = 'it' } = options
  const W       = 210
  const H       = 297
  const margin  = 10
  const gap     = 5
  const footerH = 14
  const colW    = (W - margin * 2 - gap) / 2
  const rowH    = (H - footerH - 20 - gap) / 2
  const imgH    = rowH * 0.50

  const positions = [
    { x: margin,               y: 14 },
    { x: margin + colW + gap,  y: 14 },
    { x: margin,               y: 14 + rowH + gap },
    { x: margin + colW + gap,  y: 14 + rowH + gap },
  ]

  for (let i = 0; i < works.length; i += 4) {
    pdf.addPage()
    pdf.setFillColor(250, 248, 244)
    pdf.rect(0, 0, W, H, 'F')
    drawHeader(pdf, W, title, undefined, accentRgb)

    pdf.setDrawColor(210, 200, 185)
    pdf.setLineWidth(0.2)
    pdf.line(W / 2, 12, W / 2, H - footerH)
    pdf.line(margin, 14 + rowH + gap / 2, W - margin, 14 + rowH + gap / 2)

    for (let c = 0; c < 4; c++) {
      const work = works[i + c]
      if (!work) continue

      const pos = positions[c]
      let   cy  = pos.y

      // Image — EXIF-corrected
      const primary = work.images?.find(img => img.is_primary === 1) ?? work.images?.[0]
      const imgPath = primary?.path ?? (work as any).primary_image

      pdf.setFillColor(225, 220, 210)
      pdf.roundedRect(pos.x - 0.5, cy - 0.5, colW + 1, imgH + 1, 2, 2, 'F')
      await addImage(pdf, imgPath, pos.x, cy, colW, imgH)
      cy += imgH + 3

      // Title
      pdf.setFontSize(9)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(28, 25, 23)
      const titleLines = pdf.splitTextToSize(work.title, colW)
      pdf.text(titleLines.slice(0, 2), pos.x, cy)
      cy += Math.min(titleLines.length, 2) * 4 + 2

      // Price
      if (includePrices && work.price != null) {
        pdf.setFontSize(8.5)
        pdf.setTextColor(...accentRgb)
        pdf.setFont('helvetica', 'bold')
        pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString()}`, pos.x, cy)
        cy += 5
      }

      // Availability — TRANSLATED
      if (work.availability) {
        pdf.setFontSize(6)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(130, 120, 110)
        pdf.text(translateAvailability(work.availability, lang), pos.x, cy)
        cy += 4
      }

      // Category — localised label
      if (work.category) {
        pdf.setFontSize(6.5)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(130, 120, 110)
        pdf.text(L.category, pos.x, cy)
        pdf.setFontSize(7)
        pdf.setTextColor(100, 95, 90)
        pdf.text(work.category, pos.x + 18, cy)
        cy += 4
      }

      // Technique — localised label
      if (work.technique) {
        pdf.setFontSize(6.5)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(130, 120, 110)
        pdf.text(L.technique, pos.x, cy)
        pdf.setFontSize(7)
        pdf.setTextColor(100, 95, 90)
        pdf.text(work.technique, pos.x + 18, cy)
        cy += 4
      }

      // Description brief — adaptive
      const cellBottom = pos.y + rowH - 4
      if (work.narrative_description && cy < cellBottom - 8) {
        const availH     = cellBottom - cy - 4
        const lineH      = 7 * 0.38 + 0.4
        const availLines = Math.max(2, Math.floor(availH / lineH))
        const descLines  = pdf.splitTextToSize(work.narrative_description.trim(), colW)
        const toShow     = descLines.slice(0, availLines)
        pdf.setFontSize(7)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(110, 105, 100)
        pdf.text(toShow, pos.x, cy)
        cy += toShow.length * lineH
        if (descLines.length > toShow.length) {
          pdf.setFontSize(6)
          pdf.setTextColor(150, 140, 130)
          pdf.text('…', pos.x + colW - 3, cy, { align: 'right' })
        }
      }

      // SKU small
      if (work.sku && cy < cellBottom) {
        pdf.setFontSize(6)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(160, 150, 140)
        pdf.text(work.sku, pos.x, cellBottom)
      }
    }

    drawFooter(pdf, W, H, profile, darkRgb)
  }
}

// ─── Cover page ───────────────────────────────────────────────────────────────
async function buildCoverPage(
  pdf:       jsPDF,
  options:   CatalogExportOptions,
  accentRgb: [number, number, number],
  darkRgb:   [number, number, number],
  L:         PdfLabels
): Promise<void> {
  const { title, works, profile, lang = 'it' } = options
  const W = 210
  const H = 297

  pdf.setFillColor(...accentRgb)
  pdf.rect(0, 0, W, H, 'F')

  const darkAccent = shadeRgb(accentRgb, -35)
  pdf.setFillColor(...darkAccent)
  pdf.rect(0, H - 70, W, 70, 'F')

  // Background collage — EXIF-corrected
  const worksWithImgs = works
    .filter(w => w.images?.length || (w as any).primary_image)
    .slice(0, 4)

  if (worksWithImgs.length > 0) {
    const tileW = 55, tileH = 55
    let tx = W - tileW * 2 - 8, ty = 10

    for (let ci = 0; ci < Math.min(worksWithImgs.length, 4); ci++) {
      const w   = worksWithImgs[ci]
      const img = w.images?.find(i => i.is_primary === 1) ?? w.images?.[0]
      const b64 = await loadAndFixImage(img?.path ?? (w as any).primary_image)

      if (b64) {
        try {
          pdf.setFillColor(...shadeRgb(accentRgb, -20))
          pdf.rect(tx, ty, tileW, tileH, 'F')
          const fmt = b64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
          pdf.addImage(b64, fmt, tx, ty, tileW, tileH)
          // Colour overlay
          pdf.setFillColor(...accentRgb)
          try { pdf.setGState(new (pdf as any).GState({ opacity: 0.50 })) } catch {}
          pdf.rect(tx, ty, tileW, tileH, 'F')
          try { pdf.setGState(new (pdf as any).GState({ opacity: 1.0 })) } catch {}
        } catch {}
      }

      tx += tileW + 4
      if (ci === 1) { tx = W - tileW * 2 - 8; ty += tileH + 4 }
    }
  }

  // Logo — EXIF-corrected
  if (profile?.logo_path) {
    const logoB64 = await loadAndFixImage(profile.logo_path)
    if (logoB64) {
      try {
        const fmt = logoB64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        pdf.addImage(logoB64, fmt, 14, 14, 28, 28)
      } catch {}
    }
  }

  // Artisan name
  if (profile?.name) {
    pdf.setFontSize(9)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(255, 255, 255)
    pdf.text(profile.name.toUpperCase(), 14, H * 0.42)
    if (profile.specialization) {
      pdf.setFontSize(8)
      pdf.setTextColor(220, 200, 175)
      pdf.text(profile.specialization, 14, H * 0.42 + 6)
    }
  }

  // Title
  pdf.setFontSize(30)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(255, 255, 255)
  const titleLines = pdf.splitTextToSize(title, 180)
  pdf.text(titleLines, 14, H * 0.52)

  // Work count — localised
  const wCount    = works.length
  const subtitleY = H * 0.52 + titleLines.length * 12 + 4
  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(220, 200, 175)
  pdf.text(
    `${wCount} ${wCount === 1 ? L.workSingular : L.workPlural}`,
    14, subtitleY
  )

  pdf.setFontSize(9)
  pdf.setTextColor(180, 160, 140)
  pdf.text(String(new Date().getFullYear()), W - 14, H - 18, { align: 'right' })
}

// ─── Index page ───────────────────────────────────────────────────────────────
async function buildIndexPage(
  pdf:       jsPDF,
  works:     Work[],
  options:   CatalogExportOptions,
  accentRgb: [number, number, number],
  darkRgb:   [number, number, number],
  L:         PdfLabels
): Promise<void> {
  const { title, includePrices, profile } = options
  const W = 210, H = 297, margin = 14

  pdf.addPage()
  pdf.setFillColor(250, 248, 244)
  pdf.rect(0, 0, W, H, 'F')

  pdf.setFillColor(...accentRgb)
  pdf.rect(0, 0, W, 18, 'F')
  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(255, 255, 255)
  pdf.text(L.index, margin, 12)
  pdf.setFontSize(8)
  pdf.setFont('helvetica', 'normal')
  pdf.text(title.toUpperCase(), W - margin, 12, { align: 'right' })

  let iy = 30
  works.forEach((work, idx) => {
    if (iy > H - 25) return

    pdf.setFontSize(8)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(...accentRgb)
    pdf.text(`${idx + 1}.`, margin, iy)

    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(28, 25, 23)
    const tLines = pdf.splitTextToSize(work.title, 100)
    pdf.text(tLines[0], margin + 8, iy)

    if (work.category) {
      pdf.setFontSize(7.5)
      pdf.setTextColor(120, 115, 110)
      pdf.text(work.category, W - margin - 35, iy, { align: 'right' })
    }

    if (includePrices && work.price != null) {
      pdf.setFontSize(8)
      pdf.setTextColor(...accentRgb)
      pdf.text(
        `${work.currency ?? '€'} ${work.price.toLocaleString()}`,
        W - margin, iy, { align: 'right' }
      )
    }

    pdf.setDrawColor(200, 195, 185)
    pdf.setLineWidth(0.15)
    pdf.setLineDashPattern([1, 2], 0)
    const ls = margin + 8 + pdf.getTextWidth(tLines[0]) + 3
    const le = W - margin -
      (work.category ? 37 : 2) -
      (includePrices && work.price != null ? 25 : 0)
    if (le > ls + 5) pdf.line(ls, iy - 0.8, le, iy - 0.8)
    pdf.setLineDashPattern([], 0)

    iy += 8
  })

  drawFooter(pdf, W, H, profile, darkRgb)
}

// ─── Contacts page ────────────────────────────────────────────────────────────
async function buildContactsPage(
  pdf:       jsPDF,
  options:   CatalogExportOptions,
  accentRgb: [number, number, number]
): Promise<void> {
  const { profile } = options
  const W = 210, H = 297

  pdf.addPage()
  pdf.setFillColor(...accentRgb)
  pdf.rect(0, 0, W, H, 'F')

  const dark = shadeRgb(accentRgb, -30)
  pdf.setFillColor(...dark)
  pdf.rect(0, H * 0.55, W, H * 0.45, 'F')

  // Logo — EXIF-corrected
  if (profile?.logo_path) {
    const logoB64 = await loadAndFixImage(profile.logo_path)
    if (logoB64) {
      try {
        const fmt = logoB64.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        pdf.addImage(logoB64, fmt, W / 2 - 20, H * 0.22, 40, 40)
      } catch {}
    }
  }

  if (profile?.name) {
    pdf.setFontSize(22)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(255, 255, 255)
    pdf.text(profile.name, W / 2, H * 0.46, { align: 'center' })
  }

  let cy = H * 0.56
  pdf.setFont('helvetica', 'normal')
  for (const item of [
    profile?.specialization,
    profile?.address,
    profile?.email,
    profile?.phone,
    profile?.website,
  ].filter(Boolean) as string[]) {
    pdf.setFontSize(10)
    pdf.setTextColor(220, 200, 175)
    pdf.text(item, W / 2, cy, { align: 'center' })
    cy += 9
  }

  if (profile?.signature_text) {
    pdf.setFontSize(8.5)
    pdf.setFont('helvetica', 'italic')
    pdf.setTextColor(180, 165, 145)
    const sigLines = pdf.splitTextToSize(`"${profile.signature_text}"`, W - 40)
    pdf.text(sigLines, W / 2, H - 28, { align: 'center' })
  }
}

// ─── Entry point ──────────────────────────────────────────────────────────────
export async function exportCatalogPDF(options: CatalogExportOptions): Promise<void> {
  const {
    title,
    works,
    coverColor,
    layout,
    includeIndex,
    lang = 'it',
  } = options

  if (works.length === 0) {
    throw new Error(
      lang === 'en'
        ? 'No works selected for the catalog'
        : 'Nessuna opera selezionata per il catalogo'
    )
  }

  const L         = getLabels(lang)
  const accentRgb = hexToRgb(coverColor)
  const darkRgb   = hexToRgb('#1c1917') as [number, number, number]

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit:        'mm',
    format:      'a4',
    compress:    true,
  })

  console.log('[PDF] Building cover...')
  await buildCoverPage(pdf, options, accentRgb, darkRgb, L)

  if (includeIndex) {
    console.log('[PDF] Building index...')
    await buildIndexPage(pdf, works, options, accentRgb, darkRgb, L)
  }

  console.log(`[PDF] Building ${works.length} work pages (layout: ${layout})...`)
  if (layout === '2-per-page') {
    await buildTwoPerPage(pdf, works, options, accentRgb, darkRgb, L)
  } else if (layout === 'compact') {
    await buildCompact(pdf, works, options, accentRgb, darkRgb, L)
  } else {
    await buildOnePerPage(pdf, works, options, accentRgb, darkRgb, L)
  }

  console.log('[PDF] Building contacts page...')
  await buildContactsPage(pdf, options, accentRgb)

  const filePath = await window.craftbook.export.showSaveDialog({
    defaultPath: `catalog-${title.replace(/\s+/g, '-').toLowerCase()}.pdf`,
    filters:     [{ name: 'PDF', extensions: ['pdf'] }],
  })

  if (!filePath) {
    console.log('[PDF] Save cancelled')
    return
  }

  const buf = pdf.output('arraybuffer')
  await window.craftbook.export.writeFile(filePath, buf)
  await window.craftbook.export.openFile(filePath)
  console.log('[PDF] Done:', filePath)
}
