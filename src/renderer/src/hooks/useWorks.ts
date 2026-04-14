import { useState, useCallback } from 'react'
import { Work, WorkFilters } from '../types'

export function useWorks() {
  const [works, setWorks] = useState<Work[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchWorks = useCallback(async (filters?: WorkFilters) => {
    setLoading(true)
    setError(null)
    try {
      const data = await window.craftbook.works.getAll(filters)
      setWorks(data)
    } catch (err) {
      setError('Errore caricamento opere')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const createWork = useCallback(async (work: Partial<Work>, tags: string[]) => {
    const id = await window.craftbook.works.create(work, tags)
    await fetchWorks()
    return id
  }, [fetchWorks])

  const updateWork = useCallback(async (id: number, work: Partial<Work>, tags?: string[]) => {
    await window.craftbook.works.update(id, work, tags)
    await fetchWorks()
  }, [fetchWorks])

  const deleteWork = useCallback(async (id: number) => {
    await window.craftbook.works.delete(id)
    await fetchWorks()
  }, [fetchWorks])

  return { works, loading, error, fetchWorks, createWork, updateWork, deleteWork }
}