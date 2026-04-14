import React from 'react'
import { clsx } from 'clsx'

// ─── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?:    string
  error?:    string
  hint?:     string
  required?: boolean
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  required,
  className,
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-wider uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          {label}
          {required && (
            <span style={{ color: 'var(--accent)' }} className="ml-1">*</span>
          )}
        </label>
      )}
      <input
        id={inputId}
        className={clsx(
          'w-full rounded-xl px-3 py-2 text-sm transition-colors duration-200',
          'focus:outline-none focus:ring-2',
          className
        )}
        style={{
          background:  'var(--bg-input)',
          border:      error
            ? '1px solid #ef4444'
            : '1px solid var(--border-subtle)',
          color:       'var(--text-primary)',
          // Ring color via CSS var non supportato direttamente,
          // usiamo box-shadow per il focus ring
        }}
        onFocus={e => {
          e.currentTarget.style.borderColor = 'var(--accent)'
          e.currentTarget.style.boxShadow   = '0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent)'
        }}
        onBlur={e => {
          e.currentTarget.style.borderColor = error ? '#ef4444' : 'var(--border-subtle)'
          e.currentTarget.style.boxShadow   = 'none'
        }}
        {...props}
      />
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
      {hint && !error && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{hint}</p>
      )}
    </div>
  )
}

// ─── Textarea ─────────────────────────────────────────────────────────────────
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?:    string
  error?:    string
  hint?:     string
  required?: boolean
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  hint,
  required,
  className,
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-wider uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          {label}
          {required && (
            <span style={{ color: 'var(--accent)' }} className="ml-1">*</span>
          )}
        </label>
      )}
      <textarea
        id={inputId}
        className={clsx(
          'w-full rounded-xl px-3 py-2 text-sm transition-colors duration-200 resize-none',
          'focus:outline-none',
          className
        )}
        style={{
          background: 'var(--bg-input)',
          border:     error
            ? '1px solid #ef4444'
            : '1px solid var(--border-subtle)',
          color:      'var(--text-primary)',
        }}
        onFocus={e => {
          e.currentTarget.style.borderColor = 'var(--accent)'
          e.currentTarget.style.boxShadow   = '0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent)'
        }}
        onBlur={e => {
          e.currentTarget.style.borderColor = error ? '#ef4444' : 'var(--border-subtle)'
          e.currentTarget.style.boxShadow   = 'none'
        }}
        {...props}
      />
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
      {hint && !error && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{hint}</p>
      )}
    </div>
  )
}

// ─── Select ───────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?:    string
  error?:    string
  hint?:     string
  required?: boolean
  options:   { value: string; label: string }[]
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  hint,
  required,
  options,
  className,
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-wider uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          {label}
          {required && (
            <span style={{ color: 'var(--accent)' }} className="ml-1">*</span>
          )}
        </label>
      )}

      {/*
        Il wrapper con appearance-none + icona custom garantisce
        testo e sfondo consistenti su tutti i browser/OS,
        eliminando il problema del testo invisibile nelle <option>.
      */}
      <div className="relative">
        <select
          id={inputId}
          className={clsx(
            'w-full rounded-xl px-3 py-2 pr-9 text-sm',
            'transition-colors duration-200 cursor-pointer',
            'focus:outline-none',
            // Rimuove l'aspetto nativo del browser (freccia, bordi OS)
            'appearance-none',
            className
          )}
          style={{
            background:  'var(--bg-input)',
            border:      error
              ? '1px solid #ef4444'
              : '1px solid var(--border-subtle)',
            color:       'var(--text-primary)',
            // Forza il colore anche quando il campo è disabilitato
            WebkitTextFillColor: 'var(--text-primary)',
          }}
          onFocus={e => {
            e.currentTarget.style.borderColor = 'var(--accent)'
            e.currentTarget.style.boxShadow   = '0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent)'
          }}
          onBlur={e => {
            e.currentTarget.style.borderColor = error ? '#ef4444' : 'var(--border-subtle)'
            e.currentTarget.style.boxShadow   = 'none'
          }}
          {...props}
        >
          {options.map(opt => (
            <option
              key={opt.value}
              value={opt.value}
              style={{
                /*
                  Queste regole inline sulle <option> sono necessarie:
                  i browser ignorano le classi CSS sulle option native.
                  Usiamo colori hardcoded scuri così funziona in ogni tema
                  e in ogni OS (Windows, macOS, Linux).
                */
                backgroundColor: '#1c1917',  /* stone-900 — sempre scuro */
                color:           '#f5f5f4',  /* stone-100 — sempre chiaro */
                padding:         '4px 8px',
              }}
            >
              {opt.label}
            </option>
          ))}
        </select>

        {/* Freccia custom — sostituisce quella nativa rimossa da appearance-none */}
        <div
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          style={{ color: 'var(--text-muted)' }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M2.5 4.5L6 8L9.5 4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
      {hint && !error && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{hint}</p>
      )}
    </div>
  )
}