import jsPDF from 'jspdf'
import QRCode from 'qrcode'
import { Work, ArtisanProfile } from '../types'

// ─── Shared helpers ───────────────────────────────────────────────────────────

export type PrintTemplate = 'classico' | 'moderno' | 'compatto'

interface PDFContext {
  pdf:     jsPDF
  W:       number   // 210
  H:       number   // 297
  margin:  number
  work:    Work
  profile?: ArtisanProfile
}

async function loadImageB64(path: string): Promise<string | null> {
  if (!path) return null
  try {
    return await window.craftbook.images.toBase64(path)
  } catch {
    return null
  }
}

async function generateQR(workId?: number, sku?: string): Promise<string | null> {
  if (!workId && !sku) return null
  try {
    return await QRCode.toDataURL(`craftbook://work/${workId ?? sku}`, {
      width: 80, margin: 1,
      color: { dark: '#1c1917', light: '#fdf8f3' },
    })
  } catch {
    return null
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return r
    ? [parseInt(r[1], 16), parseInt(r[2], 16), parseInt(r[3], 16)]
    : [201, 125, 58]
}

// truncate text to fit width
function truncate(pdf: jsPDF, text: string, maxW: number): string {
  if (pdf.getTextWidth(text) <= maxW) return text
  let t = text
  while (t.length > 0 && pdf.getTextWidth(t + '…') > maxW) {
    t = t.slice(0, -1)
  }
  return t + '…'
}

// ─── TEMPLATE 1: CLASSICO ────────────────────────────────────────────────────
// Layout originale: header scuro, immagine sinistra, dati destra, blocchi testo

export async function renderClassico(ctx: PDFContext): Promise<void> {
  const { pdf, W, H, margin, work, profile } = ctx
  const contentW = W - margin * 2
  const craft: [number, number, number] = [201, 125, 58]

  // Background
  pdf.setFillColor(248, 246, 242)
  pdf.rect(0, 0, W, H, 'F')

  // Header bar
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, 0, W, 45, 'F')

  let headerX = margin
  const logoB64 = profile?.logo_path
    ? await loadImageB64(profile.logo_path)
    : null

  if (logoB64) {
    pdf.addImage(logoB64, 'JPEG', margin, 8, 25, 25)
    headerX = margin + 30
  }

  if (profile?.name) {
    pdf.setFontSize(8)
    pdf.setTextColor(180, 160, 140)
    pdf.text(profile.name.toUpperCase(), headerX, 17)
    if (profile.specialization) {
      pdf.setFontSize(7)
      pdf.setTextColor(120, 113, 108)
      pdf.text(profile.specialization, headerX, 23)
    }
  }

  if (work.sku) {
    pdf.setFontSize(8)
    pdf.setTextColor(120, 113, 108)
    pdf.text(work.sku, W - margin, 17, { align: 'right' })
  }
  if (work.creation_date) {
    pdf.setFontSize(7)
    pdf.setTextColor(100, 90, 80)
    pdf.text(work.creation_date, W - margin, 23, { align: 'right' })
  }

  // Main image
  const primaryImage = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]
  let imageEndY = 50

  if (primaryImage?.path) {
    const b64 = await loadImageB64(primaryImage.path)
    if (b64) {
      pdf.setFillColor(220, 215, 205)
      pdf.roundedRect(margin - 1, 49, 82, 82, 3, 3, 'F')
      pdf.addImage(b64, 'JPEG', margin, 50, 80, 80)
      imageEndY = 135
    }
  }

  // Title + price block
  const textX = margin + 85
  const textW = W - textX - margin

  pdf.setFontSize(20)
  pdf.setTextColor(28, 25, 23)
  pdf.setFont('helvetica', 'bold')
  const titleLines = pdf.splitTextToSize(work.title, textW)
  pdf.text(titleLines, textX, 58)
  let iy = 58 + titleLines.length * 8

  if (work.price != null) {
    pdf.setFontSize(16)
    pdf.setTextColor(...craft)
    pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString('it-IT')}`, textX, iy)
    iy += 8
  }

  if (work.availability) {
    pdf.setFontSize(8)
    pdf.setTextColor(120, 113, 108)
    pdf.text(work.availability.toUpperCase(), textX, iy)
    iy += 7
  }

  pdf.setFont('helvetica', 'normal')
  const quickInfo: [string, string | undefined | null][] = [
    ['CATEGORIA',   work.category],
    ['TECNICA',     work.technique],
    ['MATERIALI',   work.materials],
    ['CONDIZIONE',  work.condition],
  ]
  for (const [label, value] of quickInfo) {
    if (!value) continue
    pdf.setFontSize(7)
    pdf.setTextColor(120, 113, 108)
    pdf.text(label, textX, iy)
    pdf.setFontSize(8)
    pdf.setTextColor(40, 35, 30)
    const vl = pdf.splitTextToSize(value, textW - 28)
    pdf.text(vl, textX + 28, iy)
    iy += vl.length > 1 ? vl.length * 4.5 : 6
  }

  const dims = [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean)
  if (dims.length) {
    pdf.setFontSize(7); pdf.setTextColor(120, 113, 108)
    pdf.text('DIMENSIONI', textX, iy)
    pdf.setFontSize(8); pdf.setTextColor(40, 35, 30)
    pdf.text(dims.join(' × ') + ' cm', textX + 28, iy)
    iy += 6
  }
  if (work.weight_kg) {
    pdf.setFontSize(7); pdf.setTextColor(120, 113, 108)
    pdf.text('PESO', textX, iy)
    pdf.setFontSize(8); pdf.setTextColor(40, 35, 30)
    pdf.text(`${work.weight_kg} kg`, textX + 28, iy)
    iy += 6
  }

  // Divider
  const divY = Math.max(imageEndY, iy) + 5
  pdf.setDrawColor(...craft)
  pdf.setLineWidth(0.5)
  pdf.line(margin, divY, W - margin, divY)
  let y = divY + 8

  // Body sections
  const addSection = (title: string, text: string, maxLines = 8) => {
    if (!text || y > H - 55) return
    pdf.setFontSize(8.5)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(28, 25, 23)
    pdf.text(title, margin, y); y += 5
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(60, 55, 50)
    const lines = pdf.splitTextToSize(text, contentW)
    pdf.text(lines.slice(0, maxLines), margin, y)
    y += Math.min(lines.length, maxLines) * 4.5 + 5
  }

  addSection('DESCRIZIONE',          work.narrative_description ?? '', 10)
  addSection('ISPIRAZIONE',          work.inspiration ?? '', 5)
  addSection('PROCESSO PRODUTTIVO',  work.production_process ?? '', 5)

  // Tags
  if (work.tags?.length && y < H - 50) {
    pdf.setFontSize(7); pdf.setTextColor(120, 113, 108)
    pdf.text(work.tags.map(t => `#${t}`).join('  '), margin, y); y += 6
  }

  // Authenticity
  if ((work.certificate || work.edition_limited || work.serial_number) && y < H - 45) {
    if (work.certificate) {
      pdf.setFontSize(7); pdf.setTextColor(100, 120, 100)
      pdf.text('✓ Certificato di autenticità', margin, y); y += 5
    }
    if (work.edition_limited) {
      pdf.setFontSize(7); pdf.setTextColor(100, 113, 108)
      pdf.text(`Edizione: ${work.edition_limited}`, margin, y); y += 5
    }
    if (work.serial_number) {
      pdf.setFontSize(7); pdf.setTextColor(100, 113, 108)
      pdf.text(`N° serie: ${work.serial_number}`, margin, y); y += 5
    }
  }

  // Gallery thumbnails
  const others = work.images?.filter(i => i.is_primary !== 1).slice(0, 4) ?? []
  if (others.length && y < H - 48) {
    pdf.setFontSize(7); pdf.setTextColor(120, 113, 108)
    pdf.text('GALLERY', margin, y); y += 4
    let tx = margin
    for (const img of others) {
      const b = await loadImageB64(img.path)
      if (b) { pdf.addImage(b, 'JPEG', tx, y, 22, 22); tx += 25 }
    }
    y += 28
  }

  // QR
  const qr = await generateQR(work.id, work.sku)
  if (qr) pdf.addImage(qr, 'PNG', W - margin - 22, H - 44, 22, 22)

  // Footer
  pdf.setFillColor(28, 25, 23)
  pdf.rect(0, H - 18, W, 18, 'F')
  pdf.setFontSize(7); pdf.setTextColor(100, 90, 80)
  if (profile?.signature_text) {
    const sl = pdf.splitTextToSize(profile.signature_text, contentW - 30)
    pdf.text(sl[0], margin, H - 11)
  }
  if (profile?.email)   pdf.text(profile.email,   margin,       H - 6)
  if (profile?.phone)   pdf.text(profile.phone,   W / 2,        H - 6, { align: 'center' })
  if (profile?.website) pdf.text(profile.website, W - margin,   H - 6, { align: 'right' })
}

// ─── TEMPLATE 2: MODERNO ─────────────────────────────────────────────────────
// Layout: immagine full-width in cima (40% altezza),
// banda colorata accent, due colonne dati, tipografia grande

export async function renderModerno(ctx: PDFContext): Promise<void> {
  const { pdf, W, H, margin, work, profile } = ctx
  const craft: [number, number, number] = [201, 125, 58]
  const dark:  [number, number, number] = [28, 25, 23]
  const cream: [number, number, number] = [253, 248, 243]
  const stone: [number, number, number] = [240, 237, 230]

  // Background bianco caldo
  pdf.setFillColor(...cream)
  pdf.rect(0, 0, W, H, 'F')

  // ── Hero image full-width ──
  const IMG_H = 108   // ~36% of A4
  const primaryImage = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]

  // Placeholder se no immagine
  pdf.setFillColor(...stone)
  pdf.rect(0, 0, W, IMG_H, 'F')

  if (primaryImage?.path) {
    const b64 = await loadImageB64(primaryImage.path)
    if (b64) {
      pdf.addImage(b64, 'JPEG', 0, 0, W, IMG_H,
        undefined, 'FAST')
    }
  }

  // Gradient overlay sul fondo immagine
  // (simulato con rettangolo semi-trasparente)
  pdf.setFillColor(0, 0, 0)
  pdf.setGState(pdf.GState({ opacity: 0.45 }))
  pdf.rect(0, IMG_H - 40, W, 40, 'F')
  pdf.setGState(pdf.GState({ opacity: 1.0 }))

  // SKU sull'immagine in basso a sinistra
  if (work.sku) {
    pdf.setFontSize(7.5)
    pdf.setTextColor(200, 190, 175)
    pdf.setFont('helvetica', 'normal')
    pdf.text(work.sku, margin, IMG_H - 8)
  }

  // Data sull'immagine in basso a destra
  if (work.creation_date) {
    pdf.setFontSize(7.5)
    pdf.setTextColor(200, 190, 175)
    pdf.text(work.creation_date, W - margin, IMG_H - 8, { align: 'right' })
  }

  // ── Accent strip ──
  pdf.setFillColor(...craft)
  pdf.rect(0, IMG_H, W, 6, 'F')

  // ── Title block ──
  let y = IMG_H + 16

  // Categoria badge
  if (work.category) {
    pdf.setFillColor(...craft)
    pdf.setGState(pdf.GState({ opacity: 0.15 }))
    const catW = pdf.getTextWidth(work.category.toUpperCase()) + 10
    pdf.roundedRect(margin, y - 5.5, catW, 8, 1, 1, 'F')
    pdf.setGState(pdf.GState({ opacity: 1.0 }))
    pdf.setFontSize(7)
    pdf.setTextColor(...craft)
    pdf.setFont('helvetica', 'bold')
    pdf.text(work.category.toUpperCase(), margin + 5, y)
    y += 9
  }

  // Titolo grande
  pdf.setFontSize(26)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(...dark)
  const titleLines = pdf.splitTextToSize(work.title, W - margin * 2)
  pdf.text(titleLines.slice(0, 2), margin, y)
  y += titleLines.slice(0, 2).length * 10 + 2

  // Prezzo
  if (work.price != null) {
    pdf.setFontSize(18)
    pdf.setTextColor(...craft)
    pdf.setFont('helvetica', 'bold')
    pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString('it-IT')}`, margin, y)

    // Disponibilità inline
    if (work.availability) {
      pdf.setFontSize(8)
      pdf.setTextColor(120, 113, 108)
      pdf.setFont('helvetica', 'normal')
      pdf.text(work.availability, W - margin, y, { align: 'right' })
    }
    y += 9
  }

  // ── Divider sottile ──
  pdf.setDrawColor(220, 213, 200)
  pdf.setLineWidth(0.3)
  pdf.line(margin, y, W - margin, y)
  y += 8

  // ── Due colonne info ──
  const col1X = margin
  const col2X = W / 2 + 3
  const colW  = W / 2 - margin - 3

  const infoRows: [string, string | undefined | null][] = [
    ['Tecnica',    work.technique],
    ['Materiali',  work.materials],
    ['Dimensioni', [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean).join(' × ') + ([work.height_cm, work.width_cm, work.depth_cm].some(Boolean) ? ' cm' : '') || null],
    ['Peso',       work.weight_kg ? `${work.weight_kg} kg` : null],
    ['Condizione', work.condition],
    ['Stile',      work.style],
  ].filter(([, v]) => !!v) as [string, string][]

  const leftRows  = infoRows.slice(0, Math.ceil(infoRows.length / 2))
  const rightRows = infoRows.slice(Math.ceil(infoRows.length / 2))
  const startY    = y

  for (const [label, value] of leftRows) {
    pdf.setFontSize(6.5)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(150, 140, 130)
    pdf.text(label.toUpperCase(), col1X, y)
    pdf.setFontSize(8.5)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(...dark)
    const vl = pdf.splitTextToSize(value, colW)
    pdf.text(vl.slice(0, 2), col1X, y + 4)
    y += vl.length > 1 ? 13 : 10
  }

  let y2 = startY
  for (const [label, value] of rightRows) {
    pdf.setFontSize(6.5)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(150, 140, 130)
    pdf.text(label.toUpperCase(), col2X, y2)
    pdf.setFontSize(8.5)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(...dark)
    const vl = pdf.splitTextToSize(value, colW)
    pdf.text(vl.slice(0, 2), col2X, y2 + 4)
    y2 += vl.length > 1 ? 13 : 10
  }

  y = Math.max(y, y2) + 4

  // ── Divider ──
  pdf.setDrawColor(220, 213, 200)
  pdf.setLineWidth(0.3)
  pdf.line(margin, y, W - margin, y)
  y += 8

  // ── Descrizione con large first letter ──
  if (work.narrative_description) {
    const descText = work.narrative_description
    const firstChar = descText.charAt(0)
    const restText  = descText.slice(1)

    // Drop cap
    pdf.setFontSize(32)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(...craft)
    pdf.text(firstChar, margin, y + 8)

    // Resto testo
    pdf.setFontSize(8.5)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(60, 55, 50)
    const restLines = pdf.splitTextToSize(restText, W - margin * 2 - 14)
    pdf.text(restLines.slice(0, 4), margin + 14, y + 1)
    y += Math.min(restLines.length, 4) * 4.5 + 10

    // Righe successive se spazio
    if (restLines.length > 4 && y < H - 60) {
      const moreLines = pdf.splitTextToSize(
        work.narrative_description,
        W - margin * 2
      )
      const already = restLines.slice(0, 4).join(' ').length
      const remaining = work.narrative_description.slice(already + 1)
      if (remaining.trim()) {
        const remLines = pdf.splitTextToSize(remaining, W - margin * 2)
        pdf.text(remLines.slice(0, 4), margin, y)
        y += Math.min(remLines.length, 4) * 4.5 + 5
      }
    }
  }

  // Ispirazione in corsivo
  if (work.inspiration && y < H - 55) {
    pdf.setFontSize(8)
    pdf.setFont('helvetica', 'bolditalic')
    pdf.setTextColor(150, 140, 130)
    pdf.text('Ispirazione:', margin, y); y += 5
    pdf.setFont('helvetica', 'italic')
    pdf.setFontSize(8)
    pdf.setTextColor(80, 75, 70)
    const il = pdf.splitTextToSize(work.inspiration, W - margin * 2)
    pdf.text(il.slice(0, 3), margin, y)
    y += Math.min(il.length, 3) * 4.5 + 5
  }

  // Tags orizzontali con pill
  if (work.tags?.length && y < H - 50) {
    let tx = margin
    for (const tag of work.tags.slice(0, 8)) {
      const tw = pdf.getTextWidth(`#${tag}`) + 6
      if (tx + tw > W - margin) break
      pdf.setFillColor(...craft)
      pdf.setGState(pdf.GState({ opacity: 0.12 }))
      pdf.roundedRect(tx, y - 4, tw, 7, 1.5, 1.5, 'F')
      pdf.setGState(pdf.GState({ opacity: 1.0 }))
      pdf.setFontSize(7)
      pdf.setTextColor(...craft)
      pdf.text(`#${tag}`, tx + 3, y + 0.5)
      tx += tw + 3
    }
    y += 12
  }

  // Gallery thumbnails in basso a sinistra
  const others = work.images?.filter(i => i.is_primary !== 1).slice(0, 5) ?? []
  if (others.length && y < H - 48) {
    let tx = margin
    for (const img of others) {
      const b = await loadImageB64(img.path)
      if (b) {
        pdf.setFillColor(220, 215, 205)
        pdf.roundedRect(tx - 0.5, y - 0.5, 20, 20, 2, 2, 'F')
        pdf.addImage(b, 'JPEG', tx, y, 19, 19)
        tx += 22
      }
    }
    y += 25
  }

  // ── QR code ──
  const qr = await generateQR(work.id, work.sku)
  if (qr) {
    pdf.addImage(qr, 'PNG', W - margin - 24, H - 46, 24, 24)
    pdf.setFontSize(6)
    pdf.setTextColor(150, 140, 130)
    pdf.text('Scheda digitale', W - margin - 12, H - 20, { align: 'center' })
  }

  // ── Logo artigiano (in basso a sinistra) ──
  const logoB64 = profile?.logo_path ? await loadImageB64(profile.logo_path) : null
  if (logoB64) {
    pdf.addImage(logoB64, 'JPEG', margin, H - 44, 18, 18)
  }

  // ── Footer moderno — linea accent + testo ──
  pdf.setFillColor(...craft)
  pdf.rect(0, H - 14, W, 2, 'F')

  pdf.setFontSize(7)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(100, 90, 80)

  const footerY = H - 7
  const footerParts = [
    profile?.name,
    profile?.email,
    profile?.phone,
    profile?.website,
  ].filter(Boolean) as string[]

  const footerText = footerParts.join('  ·  ')
  if (footerText) pdf.text(footerText, W / 2, footerY, { align: 'center' })

  if (profile?.signature_text && footerParts.length === 0) {
    const sl = pdf.splitTextToSize(profile.signature_text, W - margin * 2)
    pdf.text(sl[0], W / 2, footerY, { align: 'center' })
  }
}

// ─── TEMPLATE 3: COMPATTO ────────────────────────────────────────────────────
// Layout: tutto su una pagina A4 in formato scheda/etichetta densa,
// ideale per cataloghi fisici, fiere, schede tecniche rapide.
// Struttura: header minimo | immagine piccola a sx | griglia dati a dx |
//            sezione testo ridotta | footer con tutti i contatti

export async function renderCompatto(ctx: PDFContext): Promise<void> {
  const { pdf, W, H, margin, work, profile } = ctx
  const craft: [number, number, number] = [201, 125, 58]
  const dark:  [number, number, number] = [28, 25, 23]
  const mid:   [number, number, number] = [248, 245, 240]

  // Background
  pdf.setFillColor(...mid)
  pdf.rect(0, 0, W, H, 'F')

  // White card area (lascia bordo visibile)
  pdf.setFillColor(255, 255, 255)
  pdf.roundedRect(6, 6, W - 12, H - 12, 4, 4, 'F')

  // ── Header compresso ──
  pdf.setFillColor(...dark)
  pdf.roundedRect(6, 6, W - 12, 22, 4, 4, 'F')
  // Fix angoli inferiori arrotondati
  pdf.setFillColor(...dark)
  pdf.rect(6, 20, W - 12, 8, 'F')

  // Logo
  const logoB64 = profile?.logo_path ? await loadImageB64(profile.logo_path) : null
  let hx = margin + 2
  if (logoB64) {
    pdf.addImage(logoB64, 'JPEG', hx, 10, 14, 14)
    hx += 18
  }

  if (profile?.name) {
    pdf.setFontSize(8)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(220, 210, 195)
    pdf.text(profile.name, hx, 17)
  }

  // SKU + data a destra
  pdf.setFontSize(7)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(150, 140, 130)
  const headerRight = [work.sku, work.creation_date].filter(Boolean).join('  ·  ')
  if (headerRight) pdf.text(headerRight, W - margin - 2, 17, { align: 'right' })

  // ── Body: immagine sinistra + dati destra ──
  const BODY_Y  = 34
  const IMG_W   = 62
  const IMG_H   = 62
  const INFO_X  = margin + IMG_W + 8
  const INFO_W  = W - INFO_X - margin

  // Image
  pdf.setFillColor(235, 230, 220)
  pdf.roundedRect(margin, BODY_Y, IMG_W, IMG_H, 3, 3, 'F')

  const primaryImage = work.images?.find(i => i.is_primary === 1) ?? work.images?.[0]
  if (primaryImage?.path) {
    const b64 = await loadImageB64(primaryImage.path)
    if (b64) pdf.addImage(b64, 'JPEG', margin, BODY_Y, IMG_W, IMG_H)
  }

  // Thumbnail secondarie sotto l'immagine
  const others = work.images?.filter(i => i.is_primary !== 1).slice(0, 3) ?? []
  let thumbX = margin
  for (const img of others) {
    const b = await loadImageB64(img.path)
    if (b) {
      pdf.addImage(b, 'JPEG', thumbX, BODY_Y + IMG_H + 2, 18, 18)
      thumbX += 21
    }
  }

  // ── Dati a destra ──
  let iy = BODY_Y

  // Titolo
  pdf.setFontSize(15)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(...dark)
  const titleLines = pdf.splitTextToSize(work.title, INFO_W)
  pdf.text(titleLines.slice(0, 2), INFO_X, iy + 5)
  iy += titleLines.slice(0, 2).length * 6.5 + 4

  // Prezzo + disponibilità
  if (work.price != null) {
    pdf.setFontSize(13)
    pdf.setTextColor(...craft)
    pdf.setFont('helvetica', 'bold')
    pdf.text(`${work.currency ?? '€'} ${work.price.toLocaleString('it-IT')}`, INFO_X, iy)
    iy += 6

    if (work.availability) {
      pdf.setFontSize(7)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(120, 113, 108)
      pdf.text(work.availability, INFO_X, iy)
      iy += 6
    }
  }

  // Griglia info compatta (2 colonne)
  const gridItems: [string, string][] = ([
    ['Cat.',       work.category],
    ['Tecnica',    work.technique],
    ['Materiali',  work.materials],
    ['Dimensioni', [work.height_cm, work.width_cm, work.depth_cm].filter(Boolean).join('×') + ([work.height_cm].some(Boolean) ? 'cm' : '')],
    ['Peso',       work.weight_kg ? `${work.weight_kg}kg` : null],
    ['Condizione', work.condition],
    ['Edizione',   work.edition_limited],
    ['N° serie',   work.serial_number],
  ] as [string, string | null | undefined][]).filter(([, v]) => !!v) as [string, string][]

  const half = Math.ceil(gridItems.length / 2)
  const col1 = gridItems.slice(0, half)
  const col2 = gridItems.slice(half)
  const GC1X = INFO_X
  const GC2X = INFO_X + INFO_W / 2
  const GCW  = INFO_W / 2 - 2
  const gridStartY = iy + 3

  let g1y = gridStartY
  for (const [label, value] of col1) {
    pdf.setFontSize(6)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(150, 140, 130)
    pdf.text(label.toUpperCase(), GC1X, g1y)
    pdf.setFontSize(7.5)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(...dark)
    pdf.text(truncate(pdf, value, GCW), GC1X, g1y + 3.5)
    g1y += 8
  }

  let g2y = gridStartY
  for (const [label, value] of col2) {
    pdf.setFontSize(6)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(150, 140, 130)
    pdf.text(label.toUpperCase(), GC2X, g2y)
    pdf.setFontSize(7.5)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(...dark)
    pdf.text(truncate(pdf, value, GCW), GC2X, g2y + 3.5)
    g2y += 8
  }

  // ── Divider ──
  let y = Math.max(BODY_Y + IMG_H + (others.length ? 22 : 4), gridStartY + Math.max(col1.length, col2.length) * 8 + 4) + 4

  pdf.setDrawColor(220, 213, 200)
  pdf.setLineWidth(0.3)
  pdf.line(margin, y, W - margin, y)
  y += 6

  // ── Testo descrizione compresso ──
  if (work.narrative_description) {
    pdf.setFontSize(7.5)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(...dark)
    pdf.text('Descrizione', margin, y); y += 4

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.5)
    pdf.setTextColor(60, 55, 50)
    const dl = pdf.splitTextToSize(work.narrative_description, W - margin * 2)
    pdf.text(dl.slice(0, 6), margin, y)
    y += Math.min(dl.length, 6) * 3.8 + 4
  }

  // Ispirazione
  if (work.inspiration && y < H - 60) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'italic')
    pdf.setTextColor(120, 113, 108)
    const il = pdf.splitTextToSize(`"${work.inspiration}"`, W - margin * 2 - 8)
    pdf.text(il.slice(0, 2), margin + 4, y)
    y += Math.min(il.length, 2) * 3.8 + 4
  }

  // Manutenzione / cura (sezione chiave per artigianato)
  if ((work.care_instructions || work.cleaning_method) && y < H - 60) {
    pdf.setFontSize(7)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(150, 140, 130)
    pdf.text('CURA & MANUTENZIONE', margin, y); y += 4
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(80, 75, 70)
    const care = [work.care_instructions, work.cleaning_method].filter(Boolean).join(' — ')
    const cl = pdf.splitTextToSize(care, W - margin * 2)
    pdf.text(cl.slice(0, 2), margin, y)
    y += Math.min(cl.length, 2) * 3.8 + 3
  }

  // ── Divider ──
  if (y < H - 55) {
    pdf.setDrawColor(220, 213, 200)
    pdf.setLineWidth(0.3)
    pdf.line(margin, y, W - margin, y)
    y += 5
  }

  // ── Tags ──
  if (work.tags?.length && y < H - 48) {
    pdf.setFontSize(6.5)
    pdf.setTextColor(...craft)
    pdf.text(work.tags.slice(0, 10).map(t => `#${t}`).join('  '), margin, y)
    y += 6
  }

  // Certificato
  if (work.certificate && y < H - 44) {
    pdf.setFontSize(6.5)
    pdf.setTextColor(100, 130, 100)
    pdf.text('✓ Certificato di autenticità incluso', margin, y)
    y += 5
  }

  // ── QR code ──
  const qr = await generateQR(work.id, work.sku)
  if (qr) {
    pdf.addImage(qr, 'PNG', W - margin - 20, H - 42, 20, 20)
    pdf.setFontSize(5.5)
    pdf.setTextColor(150, 140, 130)
    pdf.text('QR scheda', W - margin - 10, H - 20, { align: 'center' })
  }

  // ── Footer compatto ──
  pdf.setFillColor(...dark)
  pdf.roundedRect(6, H - 20, W - 12, 14, 0, 0, 'F')
  // Fix arrotondamento solo angoli inferiori
  pdf.setFillColor(...dark)
  pdf.rect(6, H - 20, W - 12, 7, 'F')

  pdf.setFontSize(6.5)
  pdf.setFont('helvetica', 'normal')
  pdf.setTextColor(140, 130, 115)

  // Riga 1: firma
  if (profile?.signature_text) {
    const sl = pdf.splitTextToSize(profile.signature_text, W - margin * 4)
    pdf.text(sl[0], W / 2, H - 14, { align: 'center' })
  }

  // Riga 2: contatti
  const contacts = [profile?.email, profile?.phone, profile?.website]
    .filter(Boolean).join('   ·   ')
  if (contacts) {
    pdf.setTextColor(110, 100, 90)
    pdf.text(contacts, W / 2, H - 9, { align: 'center' })
  }
}

// ─── Master export function ───────────────────────────────────────────────────

export async function exportWorkPDFWithTemplate(
  work:     Work,
  profile:  ArtisanProfile | undefined,
  template: PrintTemplate = 'classico'
): Promise<void> {
  const pdf    = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const ctx: PDFContext = { pdf, W: 210, H: 297, margin: 15, work, profile }

  switch (template) {
    case 'classico': await renderClassico(ctx); break
    case 'moderno':  await renderModerno(ctx);  break
    case 'compatto': await renderCompatto(ctx); break
  }

  const filePath = await window.craftbook.export.showSaveDialog({
    defaultPath: `scheda-${work.sku ?? work.title.replace(/\s+/g, '-')}-${template}.pdf`,
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  })

  if (filePath) {
    const buf = pdf.output('arraybuffer')
    await window.craftbook.export.writeFile(filePath, buf)
    await window.craftbook.export.openFile(filePath)
  }
}