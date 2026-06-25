'use client'

import { useEffect, useRef } from 'react'
import type { LogEntry } from '@/lib/types'

interface Props {
  entries: LogEntry[]
}

export function ActivityLog({ entries }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries.length])

  return (
    <div className="flex flex-col h-full">
      {/* Label */}
      <div style={{
        padding: '8px 12px',
        borderBottom: '1px solid #e8e8e8',
        fontSize: 9,
        letterSpacing: '0.14em',
        color: '#999',
      }}>
        ACTIVITY
      </div>

      <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
        {entries.length === 0 ? (
          <div style={{
            padding: '16px 12px',
            fontSize: 10,
            color: '#ccc',
            letterSpacing: '0.05em',
          }}>
            —
          </div>
        ) : (
          entries.map(entry => (
            <div
              key={entry.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '32px 1fr',
                gap: '0 8px',
                padding: '5px 12px',
                borderBottom: '1px solid #f0f0f0',
                animation: 'slideIn 0.15s ease-out',
              }}
            >
              <span style={{ fontSize: 9, color: '#bbb', paddingTop: 1, fontVariantNumeric: 'tabular-nums' }}>
                {entry.time}
              </span>
              <div>
                <span style={{ fontSize: 9, color: '#111', fontWeight: 600, letterSpacing: '0.04em' }}>
                  {entry.employee.toUpperCase()}
                </span>
                <span style={{ fontSize: 9, color: '#555', display: 'block', lineHeight: 1.5 }}>
                  {entry.text}
                </span>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
