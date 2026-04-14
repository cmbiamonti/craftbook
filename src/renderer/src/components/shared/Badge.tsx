import React from 'react'
import { clsx } from 'clsx'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'craft'
  size?: 'sm' | 'md'
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md'
}) => {
  const variants = {
    default: 'bg-stone-700 text-stone-300',
    success: 'bg-emerald-900/50 text-emerald-400 border border-emerald-700/50',
    warning: 'bg-amber-900/50 text-amber-400 border border-amber-700/50',
    danger: 'bg-red-900/50 text-red-400 border border-red-700/50',
    info: 'bg-blue-900/50 text-blue-400 border border-blue-700/50',
    craft: 'bg-craft-800/50 text-craft-300 border border-craft-600/50',
  }

  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  }

  return (
    <span className={clsx(
      'inline-flex items-center font-medium rounded-lg',
      variants[variant],
      sizes[size]
    )}>
      {children}
    </span>
  )
}