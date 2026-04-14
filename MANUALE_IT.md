### `MANUALE_IT.md`
```markdown
# 📖 CraftBook — Manuale Utente

## Indice
1. [Primo avvio](#primo-avvio)
2. [Dashboard](#dashboard)
3. [Creare una scheda opera](#creare-una-scheda-opera)
4. [Gestione foto](#gestione-foto)
5. [Archivio e ricerca](#archivio-e-ricerca)
6. [Costruttore catalogo](#costruttore-catalogo)
7. [Export PDF e CSV](#export-pdf-e-csv)
8. [Modalità presentazione](#modalità-presentazione)
9. [Impostazioni profilo](#impostazioni-profilo)
10. [Backup e ripristino](#backup-e-ripristino)

---

## 1. Primo avvio

Al primo avvio, CraftBook mostra la Dashboard vuota.
**Consiglio**: inizia configurando il tuo profilo in **Impostazioni → Profilo artigiano**.
I dati del profilo vengono stampati su tutte le schede e i cataloghi PDF.

---

## 2. Dashboard

La schermata principale mostra:
- **Statistiche**: numero totale opere, disponibili, vendute, cataloghi
- **Griglia opere recenti**: click su una card apre la scheda completa
- **Filtri rapidi per categoria** sotto le statistiche
- **Pulsante "+"** per aggiungere una nuova opera

---

## 3. Creare una scheda opera

Clicca **Nuova Opera** nella barra laterale o nel pulsante "+".

Il modulo è diviso in **10 sezioni con tab**:

| Tab | Contenuto | Obbligatorio |
|-----|-----------|-------------|
| Identità | Titolo, SKU, autore, data, luogo, categoria | ✅ Titolo |
| Materiali | Materiali, provenienza, tecnica, tempo | ❌ |
| Fisiche | Dimensioni, peso, colori, condizione | ❌ |
| Foto | Foto principale e aggiuntive (max 8) | ❌ |
| Storia | Descrizione narrativa, ispirazione | ❌ |
| Commerciale | Prezzo, disponibilità, canali vendita | ❌ |
| Autenticità | Certificato, firma, numero serie | ❌ |
| Provenienza | Mostre, proprietari, eventi | ❌ |
| Manutenzione | Cura, pulizia, restauro | ❌ |
| Metadati | Tag, stile, area geografica | ❌ |

### Generazione SKU automatica
Seleziona una **Categoria** e clicca **"Genera SKU"** per ottenere un codice automatico nel formato `CE-2025-0001`.

### Navigazione nel form
- Usa i pulsanti **"← Indietro"** e **"Avanti →"** per scorrere le sezioni
- Le tab completate mostrano un segno di spunta ✓
- Puoi saltare da una tab all'altra in qualsiasi momento
- Clicca **"Salva"** in qualsiasi momento per salvare

---

## 4. Gestione foto

### Foto principale
- Clicca sull'area tratteggiata o **"sfoglia"** per selezionare
- Formati supportati: JPG, PNG, WEBP (max 10 MB)
- La foto principale viene usata nelle anteprime e nei PDF

### Foto aggiuntive (max 7)
- Clicca sul pulsante "+" nella griglia
- **Drag-and-drop** per riordinare le foto
- Hover su una foto → pulsanti per impostarla come principale o eliminarla
- L'icona ⭐ imposta la foto come principale

---

## 5. Archivio e ricerca

La pagina **Archivio** mostra tutte le opere con:

### Ricerca full-text
Digita nella barra di ricerca per cercare in: titolo, materiali, tecnica, tag.

### Filtri
Clicca **"Filtri"** per espandere il pannello:
- **Categoria**: filtra per tipo di artigianato
- **Disponibilità**: disponibile / venduto
- **Tag**: filtra per parola chiave
- **Ordina per**: data inserimento, titolo, prezzo, data creazione

### Vista griglia / lista
Usa i pulsanti in alto a destra per cambiare la visualizzazione.

---

## 6. Costruttore catalogo

Vai a **Cataloghi** nella sidebar.

### Creare un catalogo
1. **Seleziona le opere** dalla lista a sinistra (checkbox)
2. Inserisci il **Titolo catalogo**
3. Scegli il **Colore copertina**
4. Seleziona il **Layout**: 1 per pagina / 2 per pagina / Compatto
5. Attiva/disattiva: prezzi, QR code, indice
6. L'**anteprima** si aggiorna in tempo reale

### Generare il PDF
Clicca **"Genera PDF"** → scegli dove salvare il file.

Il PDF include:
- **Copertina** con titolo, nome artigiano, logo
- **Indice** (opzionale)
- **Schede opere** nel layout scelto
- **Pagina contatti** finale

### Salvare il catalogo
Clicca il pulsante 💾 per salvare la configurazione del catalogo per uso futuro.

---

## 7. Export PDF e CSV

### Scheda singola PDF
Dalla scheda opera, clicca **"Stampa"** o l'icona ↓.
Il PDF A4 include: foto, dati identità, descrizione, materiali, prezzo, QR code, logo e footer artigiano.

### Export CSV
In **Archivio** → **"Esporta CSV"** per esportare tutte le opere in formato compatibile con Etsy/Amazon Handmade.

### Import CSV
In **Archivio** → **"Importa CSV"** per importare opere da un file CSV con intestazioni standard.

---

## 8. Modalità presentazione

Clicca **"Modalità presentazione"** in fondo alla sidebar.

### Controlli
- **← →** o **Space**: opera precedente/successiva
- **P**: avvia/pausa auto-play (ogni 5 secondi)
- **ESC**: esci dalla modalità presentazione
- **Pallini**: click per saltare a un'opera specifica

---

## 9. Impostazioni profilo

Vai a **Impostazioni → Profilo artigiano**.

Compila:
- **Nome / Studio**: stampato su tutte le schede
- **Specializzazione**: es. "Ceramica artigianale, Toscana"
- **Sito / Instagram**
- **Email, Telefono, Indirizzo**
- **Testo firma**: frase stampata in fondo alle schede

### Logo
Clicca sull'area logo o "Carica logo" per selezionare un'immagine (PNG, JPG, SVG).
Il logo appare nell'header dei PDF e della pagina contatti del catalogo.

---

## 10. Backup e ripristino

### Backup manuale
**Impostazioni → Backup & dati → "Backup ora"**
Salva una copia del database `.db` in una cartella a scelta.

### Ripristino
**Impostazioni → Backup & dati → "Ripristina"**
Seleziona un file `.db` di backup → riavvia l'app.

### Posizione database
Il database è salvato localmente in:
- **Windows**: `%APPDATA%\craftbook\craftbook.db`
- **macOS**: `~/Library/Application Support/craftbook/craftbook.db`
```
