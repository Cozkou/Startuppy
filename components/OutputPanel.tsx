'use client'

import { useState } from 'react'
import type { Output } from '@/lib/types'

interface Props {
  outputs: Output[]
}

const TYPE_EXT: Record<string, string> = {
  plan:       'plan.md',
  video_idea: 'video-ideas.md',
  social_post:'social-strategy.md',
  research:   'trend-report.md',
  summary:    'ceo-notes.md',
}

export function OutputPanel({ outputs }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const selectedOutput = outputs.find(o => o.id === selected)

  return (
    <div className="flex flex-col h-full">
      {/* Label */}
      <div style={{
        padding: '8px 12px',
        borderBottom: '1px solid #e8e8e8',
        fontSize: 9,
        letterSpacing: '0.14em',
        color: '#999',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span>OUTPUTS</span>
        {outputs.length > 0 && (
          <span style={{ color: '#ccc' }}>{outputs.length}</span>
        )}
      </div>

      {!selectedOutput ? (
        <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
          {outputs.length === 0 ? (
            <div style={{ padding: '16px 12px', fontSize: 10, color: '#ccc' }}>—</div>
          ) : (
            outputs.map(output => (
              <button
                key={output.id}
                onClick={() => setSelected(output.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
                  borderBottom: '1px solid #f0f0f0',
                  background: 'none',
                  cursor: 'pointer',
                  animation: 'slideIn 0.2s ease-out',
                  display: 'block',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
                  <span style={{ fontSize: 10, color: '#111', letterSpacing: '0.02em' }}>
                    {output.employee.toLowerCase()}/{TYPE_EXT[output.type] ?? 'output.md'}
                  </span>
                  <span style={{ fontSize: 8, color: '#bbb', fontVariantNumeric: 'tabular-nums' }}>
                    {output.timestamp}
                  </span>
                </div>
                <div style={{ fontSize: 9, color: '#999', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {output.content.slice(0, 100)}
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="flex flex-col h-full" style={{ minHeight: 0 }}>
          <button
            onClick={() => setSelected(null)}
            style={{
              padding: '6px 12px',
              borderBottom: '1px solid #e8e8e8',
              textAlign: 'left',
              background: 'none',
              cursor: 'pointer',
              fontSize: 9,
              color: '#999',
              letterSpacing: '0.08em',
            }}
          >
            ← back
          </button>
          <div style={{
            padding: '4px 12px',
            borderBottom: '1px solid #f0f0f0',
            fontSize: 9,
            color: '#555',
          }}>
            {selectedOutput.employee.toLowerCase()}/{TYPE_EXT[selectedOutput.type] ?? 'output.md'}
          </div>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0, padding: '12px' }}>
            <pre style={{
              fontSize: 10,
              color: '#333',
              lineHeight: 1.8,
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
            }}>
              {selectedOutput.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
