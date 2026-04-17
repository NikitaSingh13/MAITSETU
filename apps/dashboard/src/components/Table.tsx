/**
 * Table Component
 * Reusable data table with headers and rows
 */

import React from 'react'
import clsx from 'clsx'

interface Column<T> {
  header: string
  accessor: keyof T | ((item: T) => React.ReactNode)
  className?: string
}

interface TableProps<T> {
  columns: Column<T>[]
  data: T[]
  onRowClick?: (item: T) => void
  loading?: boolean
  emptyMessage?: string
}

const Table = React.forwardRef<HTMLTableElement, TableProps<any>>(
  (
    {
      columns,
      data,
      onRowClick,
      loading = false,
      emptyMessage = 'No data available',
    },
    ref
  ) => {
    if (loading) {
      return (
        <div className="flex justify-center items-center h-64">
          <div className="w-8 h-8 border-2 border-gray-700 border-t-blue-500 rounded-full animate-spin" />
        </div>
      )
    }

    if (data.length === 0) {
      return (
        <div className="flex justify-center items-center h-64 text-gray-400">
          {emptyMessage}
        </div>
      )
    }

    return (
      <div className="overflow-x-auto">
        <table
          ref={ref}
          className="w-full text-sm text-left text-gray-300"
        >
          <thead className="bg-gray-800 border-b border-gray-700">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className="px-6 py-4 font-semibold text-gray-200"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                onClick={() => onRowClick?.(row)}
                className={clsx(
                  'border-b border-gray-800',
                  onRowClick && 'hover:bg-gray-800/50 cursor-pointer transition-colors'
                )}
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={clsx('px-6 py-4', col.className)}
                  >
                    {typeof col.accessor === 'function'
                      ? col.accessor(row)
                      : row[col.accessor as keyof typeof row]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
)

Table.displayName = 'Table'

export default Table
