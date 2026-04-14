/**
 * imageUtils.ts
 *
 * Robust EXIF-aware image loader for PDF export.
 *
 * Strategy:
 * 1. Load image via <img> tag (browser applies EXIF orientation visually)
 * 2. Draw to canvas — this "bakes in" the visual orientation permanently
 * 3. Export as JPEG — jsPDF receives already-corrected pixels
 *
 * Why this works:
 * - Modern browsers (Chrome/Electron) automatically apply EXIF orientation
 *   when rendering <img> elements since 2020 (CSS Images Level 4 spec)
 * - Canvas drawImage() captures the RENDERED pixels (post-EXIF correction)
 * - jsPDF then gets correct pixels with no rotation needed
 *
 * The previous approach (manual EXIF parsing) failed because:
 * - EXIF byte parsing is fragile and varies by camera/app
 * - We were rotating AFTER the browser had already rotated → double rotation
 */

/**
 * Loads an image from a file path and returns a base64 JPEG
 * with correct orientation, ready for jsPDF.addImage().
 *
 * Uses the browser's built-in EXIF handling via <img> + canvas.
 */
export async function loadAndFixImage(
  filePath: string | null | undefined
): Promise<string | null> {
  if (!filePath) return null

  // Step 1: Get raw base64 from Electron main process
  let rawB64: string | null = null
  try {
    rawB64 = await window.craftbook.images.toBase64(filePath)
  } catch (err) {
    console.warn('[imageUtils] toBase64 failed for:', filePath, err)
    return null
  }

  if (!rawB64) return null

  // Step 2: Load via <img> — browser applies EXIF orientation automatically
  // Step 3: Draw to canvas — captures visually-correct pixels
  return new Promise<string | null>((resolve) => {
    const img = new Image()

    img.onload = () => {
      try {
        // naturalWidth/Height reflect the VISUAL dimensions
        // (swapped for portrait iPhone photos with orientation 6)
        const w = img.naturalWidth
        const h = img.naturalHeight

        if (w === 0 || h === 0) {
          resolve(rawB64)
          return
        }

        const canvas    = document.createElement('canvas')
        canvas.width    = w
        canvas.height   = h
        const ctx       = canvas.getContext('2d', { willReadFrequently: false })

        if (!ctx) {
          resolve(rawB64)
          return
        }

        // drawImage renders what the browser "sees" — already EXIF-corrected
        ctx.drawImage(img, 0, 0, w, h)

        // Export at high quality for PDF
        const corrected = canvas.toDataURL('image/jpeg', 0.95)

        // Verify we got something valid
        if (corrected && corrected.length > 100) {
          resolve(corrected)
        } else {
          resolve(rawB64)
        }
      } catch (err) {
        console.warn('[imageUtils] Canvas draw failed:', err)
        resolve(rawB64)
      }
    }

    img.onerror = (err) => {
      console.warn('[imageUtils] Image load failed for:', filePath, err)
      resolve(null)
    }

    // IMPORTANT: set crossOrigin before src to avoid tainted canvas issues
    img.crossOrigin = 'anonymous'

    // Setting src triggers browser decode with automatic EXIF application
    img.src = rawB64
  })
}

/**
 * Safe wrapper — never throws, returns null on any error.
 */
export async function safeLoadImage(
  filePath: string | null | undefined
): Promise<string | null> {
  try {
    return await loadAndFixImage(filePath)
  } catch {
    return null
  }
}

/**
 * Preloads multiple images in parallel.
 * Returns a Map<filePath, base64> for fast lookup.
 */
export async function preloadImages(
  filePaths: (string | null | undefined)[]
): Promise<Map<string, string>> {
  const results = new Map<string, string>()
  const unique  = [...new Set(filePaths.filter(Boolean))] as string[]

  await Promise.all(
    unique.map(async (path) => {
      const b64 = await loadAndFixImage(path)
      if (b64) results.set(path, b64)
    })
  )

  return results
}