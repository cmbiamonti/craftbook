import React, { useState, useRef } from 'react'
import { X } from 'lucide-react'

interface TagInputProps {
  tags: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  hint?: string
  label?: string
  suggestions?: string[]
}

export const TagInput: React.FC<TagInputProps> = ({
  tags,
  onChange,
  placeholder = 'Aggiungi tag...',
  hint,
  label,
  suggestions = []
}) => {
  const [input, setInput] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addTag = (tag: string) => {
    const trimmed = tag.trim().toLowerCase()
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed])
    }
    setInput('')
    setShowSuggestions(false)
  }

  const removeTag = (tag: string) => {
    onChange(tags.filter(t => t !== tag))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (input.trim()) addTag(input)
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      removeTag(tags[tags.length - 1])
    }
  }

  const filtered = suggestions.filter(
    s => s.includes(input.toLowerCase()) && !tags.includes(s)
  ).slice(0, 6)

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-xs font-semibold tracking-wider text-stone-400 uppercase">
          {label}
        </label>
      )}
      <div
        className="min-h-[42px] w-full bg-stone-800 border border-stone-600 hover:border-stone-500 
                   rounded-xl px-3 py-2 flex flex-wrap gap-1.5 cursor-text transition-colors
                   focus-within:border-craft-500 focus-within:ring-2 focus-within:ring-craft-500/20"
        onClick={() => inputRef.current?.focus()}
      >
        {tags.map(tag => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 bg-craft-800/60 text-craft-300 
                       border border-craft-600/40 text-xs px-2 py-0.5 rounded-lg"
          >
            #{tag}
            <button
              onClick={(e) => { e.stopPropagation(); removeTag(tag) }}
              className="text-craft-400 hover:text-craft-200 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={e => {
            setInput(e.target.value)
            setShowSuggestions(e.target.value.length > 0)
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder={tags.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[100px] bg-transparent text-sm text-stone-100 
                     placeholder:text-stone-500 focus:outline-none"
        />
      </div>

      {showSuggestions && filtered.length > 0 && (
        <div className="bg-stone-800 border border-stone-600 rounded-xl overflow-hidden shadow-xl z-10">
          {filtered.map(s => (
            <button
              key={s}
              onClick={() => addTag(s)}
              className="w-full text-left px-3 py-2 text-sm text-stone-300 hover:bg-stone-700 
                         hover:text-stone-100 transition-colors"
            >
              #{s}
            </button>
          ))}
        </div>
      )}

      {hint && (
        <p className="text-xs text-stone-500">{hint}</p>
      )}
    </div>
  )
}