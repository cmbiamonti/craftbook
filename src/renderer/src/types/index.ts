export interface Work {
  id?: number
  title: string
  sku?: string
  author?: string
  creation_date?: string
  production_place?: string
  category?: string
  object_type?: string
  materials?: string
  materials_provenance?: string
  technique?: string
  work_time_hours?: number
  production_process?: string
  height_cm?: number
  width_cm?: number
  depth_cm?: number
  weight_kg?: number
  colors?: string
  variants?: string
  condition?: string
  photo_notes?: string
  video_url?: string
  drawings_notes?: string
  narrative_description?: string
  inspiration?: string
  craft_tradition?: string
  cultural_meaning?: string
  awards?: string
  price?: number
  currency?: string
  availability?: string
  quantity?: number
  sales_channels?: string
  shipping_notes?: string
  shipping_cost_pct?: number
  certificate?: number
  signature?: string
  serial_number?: string
  edition_limited?: string
  documents_notes?: string
  care_instructions?: string
  material_sensitivity?: string
  cleaning_method?: string
  restoration_possible?: number
  style?: string
  geographic_area?: string
  period_collection?: string
  status?: string
  created_at?: string
  updated_at?: string
  images?: WorkImage[]
  tags?: string[]
  provenance?: ProvenanceEntry[]
  primary_image?: string
  tags_concat?: string
}

export interface WorkImage {
  id?: number
  work_id: number
  path: string
  is_primary: number
  position: number
  caption?: string
}

export interface ProvenanceEntry {
  id?: number
  work_id: number
  owner_name?: string
  event_type?: string
  event_name?: string
  location?: string
  date_from?: string
  date_to?: string
  notes?: string
}

export interface Catalog {
  id?: number
  title: string
  subtitle?: string
  cover_color?: string
  layout?: string
  include_prices?: number
  include_qr?: number
  include_index?: number
  works?: Work[]
  created_at?: string
}

export interface ArtisanProfile {
  name: string
  studio?: string
  specialization?: string
  website?: string
  instagram?: string
  email?: string
  phone?: string
  address?: string
  signature_text?: string
  logo_path?: string
  vat?: string
}

export interface AppSettings {
  profile: ArtisanProfile
  theme: 'light' | 'dark' | 'system'
  language: 'it' | 'en'
  backup_path?: string
  last_backup?: string
  auto_backup: boolean
  currency: string
  date_format: string
}

export interface WorkFilters {
  category?: string
  status?: string
  search?: string
  tag?: string
  sortBy?: string
  sortDir?: string
}

export interface Stats {
  total: number
  available: number
  sold: number
  catalogs: number
  categories: { category: string; count: number }[]
}