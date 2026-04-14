import React from 'react'
import { clsx } from 'clsx'
import { Loader2 } from 'lucide-react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: React.ReactNode
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  disabled,
  ...props
}) => {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-stone-900 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primary: 'bg-craft-600 hover:bg-craft-500 text-white focus:ring-craft-500 shadow-lg shadow-craft-900/30',
    secondary: 'bg-stone-700 hover:bg-stone-600 text-stone-100 focus:ring-stone-500',
    ghost: 'bg-transparent hover:bg-stone-800 text-stone-300 hover:text-stone-100 focus:ring-stone-600',
    danger: 'bg-red-700 hover:bg-red-600 text-white focus:ring-red-500',
    outline: 'border border-stone-600 hover:border-stone-400 text-stone-300 hover:text-stone-100 bg-transparent focus:ring-stone-500',
  }

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-6 py-3',
  }

  return (
    <button
      className={clsx(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}