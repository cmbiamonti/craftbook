### `MANUAL_EN.md`
```markdown
# 📖 CraftBook — User Manual

## Table of Contents
1. [First Launch](#first-launch)
2. [Dashboard](#dashboard)
3. [Creating a Work Card](#creating-a-work-card)
4. [Photo Management](#photo-management)
5. [Archive & Search](#archive--search)
6. [Catalog Builder](#catalog-builder)
7. [PDF & CSV Export](#pdf--csv-export)
8. [Presentation Mode](#presentation-mode)
9. [Profile Settings](#profile-settings)
10. [Backup & Restore](#backup--restore)

---

## 1. First Launch

On first launch, CraftBook shows an empty Dashboard.
**Tip**: Start by configuring your profile in **Settings → Artisan Profile**.
Profile data is printed on all cards and PDF catalogs.

---

## 2. Dashboard

The main screen shows:
- **Statistics**: total works, available, sold, catalogs
- **Recent works grid**: click a card to open the full sheet
- **Quick category filters** below statistics
- **"+" button** to add a new work

---

## 3. Creating a Work Card

Click **New Work** in the sidebar or "+" button.

The form is divided into **10 sections with tabs**:

| Tab | Content | Required |
|-----|---------|----------|
| Identity | Title, SKU, author, date, place, category | ✅ Title |
| Materials | Materials, provenance, technique, time | ❌ |
| Physical | Dimensions, weight, colors, condition | ❌ |
| Photos | Main photo and additional (max 8) | ❌ |
| Story | Narrative description, inspiration | ❌ |
| Commercial | Price, availability, sales channels | ❌ |
| Authenticity | Certificate, signature, serial number | ❌ |
| Provenance | Exhibitions, owners, events | ❌ |
| Maintenance | Care, cleaning, restoration | ❌ |
| Metadata | Tags, style, geographic area | ❌ |

### Automatic SKU Generation
Select a **Category** and click **"Generate SKU"** for an automatic code like `CE-2025-0001`.

### Form Navigation
- Use **"← Back"** and **"Next →"** to scroll through sections
- Completed tabs show a checkmark ✓
- You can jump between tabs at any time
- Click **"Save"** at any time

---

## 4. Photo Management

### Main Photo
- Click the dashed area or **"browse"** to select
- Supported formats: JPG, PNG, WEBP (max 10 MB)
- Main photo is used in previews and PDFs

### Additional Photos (max 7)
- Click "+" button in the grid
- **Drag-and-drop** to reorder photos
- Hover over a photo → buttons to set as main or delete
- ⭐ icon sets photo as main

---

## 5. Archive & Search

The **Archive** page shows all works with:

### Full-text Search
Type in the search bar to search: title, materials, technique, tags.

### Filters
Click **"Filters"** to expand the panel:
- **Category**: filter by craft type
- **Availability**: available / sold
- **Tag**: filter by keyword
- **Sort by**: insertion date, title, price, creation date

### Grid / List View
Use the buttons at top right to switch view.

---

## 6. Catalog Builder

Go to **Catalogs** in the sidebar.

### Creating a Catalog
1. **Select works** from the left list (checkboxes)
2. Enter the **Catalog title**
3. Choose the **Cover color**
4. Select **Layout**: 1 per page / 2 per page / Compact
5. Toggle: prices, QR codes, index
6. **Preview** updates in real time

### Generating the PDF
Click **"Generate PDF"** → choose where to save.

The PDF includes:
- **Cover** with title, artisan name, logo
- **Index** (optional)
- **Work sheets** in chosen layout
- **Contacts page** at the end

### Saving a Catalog
Click 💾 to save the catalog configuration for future use.

---

## 7. PDF & CSV Export

### Single Sheet PDF
From a work card, click **"Print"** or the ↓ icon.
The A4 PDF includes: photo, identity data, description, materials, price, QR code, logo and artisan footer.

### CSV Export
In **Archive** → **"Export CSV"** to export all works in Etsy/Amazon Handmade compatible format.

### CSV Import
In **Archive** → **"Import CSV"** to import works from a CSV file with standard headers.

---

## 8. Presentation Mode

Click **"Presentation mode"** at the bottom of the sidebar.

### Controls
- **← →** or **Space**: previous/next work
- **P**: start/pause auto-play (every 5 seconds)
- **ESC**: exit presentation mode
- **Dots**: click to jump to a specific work

---

## 9. Profile Settings

Go to **Settings → Artisan Profile**.

Fill in:
- **Name / Studio**: printed on all cards
- **Specialization**: e.g. "Artisan ceramics, Tuscany"
- **Website / Instagram**
- **Email, Phone, Address**
- **Signature text**: phrase printed at the bottom of cards

### Logo
Click the logo area or "Upload logo" to select an image (PNG, JPG, SVG).
The logo appears in PDF headers and the catalog contacts page.

---

## 10. Backup & Restore

### Manual Backup
**Settings → Backup & data → "Backup now"**
Saves a copy of the `.db` database to a folder of your choice.

### Restore
**Settings → Backup & data → "Restore"**
Select a `.db` backup file → restart the app.

### Database Location
The database is saved locally at:
- **Windows**: `%APPDATA%\craftbook\craftbook.db`
- **macOS**: `~/Library/Application Support/craftbook/craftbook.db`
```

---

## 📁 Final setup scripts

### `scripts/setup.sh`
```bash
#!/bin/bash
echo "🏺 CraftBook — Setup"
echo "===================="

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create assets directory
mkdir -p assets

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start development:"
echo "  npm run electron:dev"
echo ""
echo "To build for production:"
echo "  npm run build:win    # Windows"
echo "  npm run build:mac    # macOS"
```

### `scripts/setup.ps1` (Windows PowerShell)
```powershell
Write-Host "🏺 CraftBook — Setup" -ForegroundColor Cyan
Write-Host "====================" -ForegroundColor Cyan

Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install

New-Item -ItemType Directory -Force -Path "assets" | Out-Null

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "To start development:"
Write-Host "  npm run electron:dev"
Write-Host ""
Write-Host "To build:"
Write-Host "  npm run build:win"
```
