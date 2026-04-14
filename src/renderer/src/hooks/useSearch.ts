import { useState, useCallback, useMemo } from 'react'
import { Work } from '../types'

export function useSearch(works: Work[]) {
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return works.filter(work => {
      const matchesQuery = !query ||
        work.title.toLowerCase().includes(query.toLowerCase()) ||
        work.materials?.toLowerCase().includes(query.toLowerCase()) ||
        work.technique?.toLowerCase().includes(query.toLowerCase()) ||
        work.category?.toLowerCase().includes(query.toLowerCase()) ||
        work.tags?.some(t => t.includes(query.toLowerCase()))

      const matchesCategory = !selectedCategory || work.category === selectedCategory
      const matchesTag = !selectedTag || work.tags?.includes(selectedTag)
      const matchesStatus = !selectedStatus || work.status === selectedStatus

      return matchesQuery && matchesCategory && matchesTag && matchesStatus
    })
  }, [works, query, selectedCategory, selectedTag, selectedStatus])

  const reset = useCallback(() => {
    setQuery('')
    setSelectedCategory(null)
    setSelectedTag(null)
    setSelectedStatus(null)
  }, [])

  return {
    query, setQuery,
    selectedCategory, setSelectedCategory,
    selectedTag, setSelectedTag,
    selectedStatus, setSelectedStatus,
    filtered,
    reset
  }
}
