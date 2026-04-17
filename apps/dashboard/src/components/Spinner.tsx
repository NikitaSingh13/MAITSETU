/**
 * Spinner Component
 * Loading indicator
 */

import React from 'react'
import clsx from 'clsx'

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg'
  color?: 'primary' | 'white'
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ size = 'md', color = 'primary', className, ...props }, ref) => {
    const sizes = {
      sm: 'w-4 h-4',
      md: 'w-8 h-8',
      lg: 'w-12 h-12',
    }

    const colors = {
      primary: 'border-blue-500',
      white: 'border-white',
    }

    return (
      <div
        ref={ref}
        className={clsx(
          'border-2 border-gray-700 rounded-full animate-spin',
          sizes[size],
          `border-t-${colors[color].split('-')[1]}`,
          className
        )}
        style={{
          borderTopColor: color === 'primary' ? '#3b82f6' : '#ffffff',
        }}
        {...props}
      />
    )
  }
)

Spinner.displayName = 'Spinner'

export default Spinner
