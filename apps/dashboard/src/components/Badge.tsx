/**
 * Badge Component
 * Status indicators for emails, domains, etc.
 */

import React from 'react'
import clsx from 'clsx'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'error' | 'warning' | 'info' | 'pending'
  children: React.ReactNode
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'info', className, children, ...props }, ref) => {
    const variants = {
      success: 'bg-green-900/30 text-green-400 border border-green-700/50',
      error: 'bg-red-900/30 text-red-400 border border-red-700/50',
      warning: 'bg-yellow-900/30 text-yellow-400 border border-yellow-700/50',
      info: 'bg-blue-900/30 text-blue-400 border border-blue-700/50',
      pending: 'bg-gray-700/30 text-gray-400 border border-gray-700/50',
    }

    return (
      <span
        ref={ref}
        className={clsx(
          'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium',
          variants[variant],
          className
        )}
        {...props}
      >
        {children}
      </span>
    )
  }
)

Badge.displayName = 'Badge'

export default Badge
