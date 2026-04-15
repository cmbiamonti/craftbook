import React, { useEffect } from 'react'
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

import { Layout }             from './components/shared/Layout'
import { Dashboard }          from './pages/Dashboard'
import { Archive }            from './pages/Archive'
import { WorkDetailPage }     from './pages/WorkDetailPage'
import { WorkFormPage }       from './pages/WorkFormPage'
import { CatalogBuilderPage } from './pages/CatalogBuilder'
import { Settings }           from './pages/Settings'
import { useAppStore }        from './store/appStore'
import { useThemeStore }      from './store/themeStore'

// ─── Window / Electron bridge type augmentation ───────────────────────────────
declare global {
  interface Window {
    craftbook: {
      works: {
        getAll:      (filters?: object)                           => Promise<any[]>
        getById:     (id: number)                                 => Promise<any>
        create:      (work: object, tags: string[])               => Promise<number>
        update:      (id: number, work: object, tags?: string[])  => Promise<boolean>
        delete:      (id: number)                                 => Promise<boolean>
        getStats:    ()                                           => Promise<any>
        generateSKU: (category?: string)                         => Promise<string>
      }
      images: {
        upload:          (workId: number, filePaths: string[])                => Promise<any[]>
        selectFiles:     ()                                                   => Promise<string[]>
        updatePositions: (images: { id: number; position: number }[])         => Promise<boolean>
        setPrimary:      (workId: number, imageId: number)                    => Promise<boolean>
        delete:          (id: number, filePath: string)                       => Promise<boolean>
        toBase64:        (filePath: string)                                   => Promise<string | null>
      }
      tags: {
        getAll: () => Promise<{ tag: string; count: number }[]>
      }
      catalogs: {
        getAll:  ()                                                           => Promise<any[]>
        getById: (id: number)                                                => Promise<any>
        create:  (catalog: object, workIds: number[])                        => Promise<number>
        update:  (id: number, catalog: object, workIds?: number[])           => Promise<boolean>
        delete:  (id: number)                                                => Promise<boolean>
      }
      settings: {
        get:        (key: string)                 => Promise<any>
        set:        (key: string, value: unknown) => Promise<boolean>
        getAll:     ()                            => Promise<Record<string, any>>
        uploadLogo: ()                            => Promise<string | null>
      }
      provenance: {
        getByWork: (workId: number) => Promise<any[]>
        add:       (entry: object)  => Promise<number>
        delete:    (id: number)     => Promise<boolean>
      }
      backup: {
        create:  () => Promise<string | null>
        restore: () => Promise<boolean>
      }
      export: {
        showSaveDialog: (options: object)                              => Promise<string | undefined>
        writeFile:      (filePath: string, data: string | ArrayBuffer) => Promise<boolean>
        openFile:       (filePath: string)                             => Promise<void>
        csv:            (works: object[])                              => Promise<string | null>
      }
      import: {
        selectCSV: () => Promise<string | null>
      }
      theme: {
        get: ()               => Promise<string>
        set: (theme: string)  => Promise<void>
      }
    }
  }
}

// ─── App ─────────────────────────────────────────────────────────────────────
export const App: React.FC = () => {
  const { loadSettings, loadTags, currentLang } = useAppStore()
  const { init, resolved }         = useThemeStore()

  // 1. Inizializza tema (sincronizza CSS vars + listener sistema)
  useEffect(() => {
    init()
  }, [init])

  // 2. Carica dati artigiano
  useEffect(() => {
    const timer = setTimeout(() => {
      loadSettings().catch(console.error)
      loadTags().catch(console.error)
    }, 100)
    return () => clearTimeout(timer)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Stile toast adattivo al tema corrente
  const toastStyle =
    resolved === 'dark'
      ? {
          background:   '#292524',
          color:        '#e7e5e4',
          border:       '1px solid #44403c',
          borderRadius: '0.75rem',
          fontSize:     '0.875rem',
          padding:      '10px 14px',
        }
      : {
          background:   '#ffffff',
          color:        '#1c1917',
          border:       '1px solid #d6d0c8',
          borderRadius: '0.75rem',
          fontSize:     '0.875rem',
          padding:      '10px 14px',
          boxShadow:    '0 4px 16px rgba(0,0,0,0.10)',
        }

  return (
    <HashRouter
      future={{
        v7_startTransition:   true,
        v7_relativeSplatPath: true,
      }}
    >
      <Layout>
        <Routes>
          <Route path="/"               element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard"      element={<Dashboard />} />
          <Route path="/archive"        element={<Archive />} />
          <Route path="/works/new"      element={<WorkFormPage />} />
          <Route path="/works/:id"      element={<WorkDetailPage />} />
          <Route path="/works/:id/edit" element={<WorkFormPage />} />
          <Route path="/catalogs"       element={<CatalogBuilderPage />} />
          <Route path="/settings"       element={<Settings />} />
          <Route path="*"               element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>

      <Toaster
        position="bottom-right"
        containerStyle={{ zIndex: 9999 }}
        toastOptions={{
          duration: 3000,
          style:    toastStyle,
          success: { iconTheme: { primary: '#C97D3A', secondary: '#fff' } },
          error:   { duration: 5000, iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
    </HashRouter>
  )
}