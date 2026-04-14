import * as fs from 'fs'

/**
 * Legge il tag EXIF Orientation da un buffer JPEG.
 * Parsing manuale senza dipendenze — supporta little-endian e big-endian.
 */
export function readJpegOrientation(buffer: Buffer): number {
  try {
    // Verifica header JPEG: FF D8
    if (buffer[0] !== 0xFF || buffer[1] !== 0xD8) return 1

    let offset = 2

    while (offset < buffer.length - 4) {
      if (buffer[offset] !== 0xFF) break

      const marker = buffer[offset + 1]
      const segLen = buffer.readUInt16BE(offset + 2)

      // APP1 (0xFFE1) contiene EXIF
      if (marker === 0xE1 && segLen > 6) {
        // Verifica "Exif\0\0"
        if (
          buffer[offset + 4] === 0x45 &&  // E
          buffer[offset + 5] === 0x78 &&  // x
          buffer[offset + 6] === 0x69 &&  // i
          buffer[offset + 7] === 0x66 &&  // f
          buffer[offset + 8] === 0x00 &&  // \0
          buffer[offset + 9] === 0x00     // \0
        ) {
          const tiffStart = offset + 10

          // Endianness: "II" = little-endian, "MM" = big-endian
          const isLE =
            buffer[tiffStart]     === 0x49 &&
            buffer[tiffStart + 1] === 0x49

          const readU16 = (pos: number): number =>
            isLE
              ? buffer.readUInt16LE(tiffStart + pos)
              : buffer.readUInt16BE(tiffStart + pos)

          const readU32 = (pos: number): number =>
            isLE
              ? buffer.readUInt32LE(tiffStart + pos)
              : buffer.readUInt32BE(tiffStart + pos)

          // IFD0 offset
          const ifdOffset   = readU32(4)
          const numEntries  = readU16(ifdOffset)

          for (let e = 0; e < numEntries; e++) {
            const entryOff = ifdOffset + 2 + e * 12
            if (tiffStart + entryOff + 12 > buffer.length) break

            const tag = readU16(entryOff)

            // 0x0112 = Orientation
            if (tag === 0x0112) {
              const orientation = readU16(entryOff + 8)
              return orientation >= 1 && orientation <= 8 ? orientation : 1
            }
          }
        }
      }

      // SOS (Start Of Scan) = fine header
      if (marker === 0xDA) break

      offset += 2 + segLen
    }
  } catch (e) {
    console.warn('[EXIF] Parse error:', e)
  }

  return 1
}

/**
 * Corregge l'orientamento EXIF di un'immagine JPEG usando
 * il modulo `sharp` se disponibile, altrimenti restituisce il buffer originale.
 *
 * Sharp è il modo più robusto per correggere EXIF su Node.js.
 * Se non installato, usiamo il fallback Canvas-based nel renderer.
 */
export async function correctJpegOrientation(
  buffer:      Buffer,
  orientation: number
): Promise<Buffer> {
  // Nessuna correzione necessaria
  if (orientation === 1) return buffer

  // Prova con sharp (se installato)
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const sharp = require('sharp')
    const corrected = await sharp(buffer)
      .rotate()  // Auto-rotate basato su EXIF, poi rimuove il tag
      .jpeg({ quality: 93 })
      .toBuffer()
    return corrected
  } catch {
    // sharp non disponibile — ritorna buffer originale
    // La correzione avverrà nel renderer via Canvas
    return buffer
  }
}

/**
 * Legge un file immagine, corregge l'orientamento EXIF se necessario,
 * e restituisce un dataURL base64.
 *
 * Questa funzione sostituisce la semplice `fs.readFileSync` + base64
 * nell'handler IPC `images:toBase64`.
 */
export async function fileToBase64WithOrientationFix(
  filePath: string
): Promise<string | null> {
  if (!filePath || !fs.existsSync(filePath)) return null

  try {
    const buffer = fs.readFileSync(filePath)
    const ext    = filePath.split('.').pop()?.toLowerCase() ?? 'jpeg'

    // Solo JPEG può avere EXIF orientation
    if (ext === 'jpg' || ext === 'jpeg') {
      const orientation = readJpegOrientation(buffer)

      if (orientation !== 1) {
        console.log(`[EXIF] File: ${filePath.split(/[\\/]/).pop()}, Orientation: ${orientation} — correcting...`)
        const fixed = await correctJpegOrientation(buffer, orientation)
        return `data:image/jpeg;base64,${fixed.toString('base64')}`
      }
    }

    // PNG, WEBP, o JPEG senza rotazione
    const mimeMap: Record<string, string> = {
      jpg:  'image/jpeg',
      jpeg: 'image/jpeg',
      png:  'image/png',
      webp: 'image/webp',
    }
    const mime = mimeMap[ext] ?? 'image/jpeg'
    return `data:${mime};base64,${buffer.toString('base64')}`
  } catch (err) {
    console.error('[EXIF] fileToBase64WithOrientationFix error:', err)
    return null
  }
}