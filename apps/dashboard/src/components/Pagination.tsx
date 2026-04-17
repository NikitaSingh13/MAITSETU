/**
 * Pagination Component
 * Controls for navigating through paginated data
 */

import React from 'react'
import clsx from 'clsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Button from './Button'

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  isLoading?: boolean
}

const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  isLoading = false,
}) => {
  const hasPrev = page > 1
  const hasNext = page < totalPages

  return (
    <div className="flex items-center justify-between py-4">
      <div className="text-sm text-gray-400">
        Page <span className="font-medium text-gray-300">{page}</span> of{' '}
        <span className="font-medium text-gray-300">{totalPages}</span>
      </div>

      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={!hasPrev || isLoading}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={18} />
          Previous
        </Button>

        <Button
          variant="ghost"
          size="sm"
          disabled={!hasNext || isLoading}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight size={18} />
        </Button>
      </div>
    </div>
  )
}

Pagination.displayName = 'Pagination'

export default Pagination
