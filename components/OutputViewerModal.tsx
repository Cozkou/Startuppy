'use client'

import type { Output } from '@/lib/types'

interface Props {
  output: Output | null
  onClose: () => void
}

const TYPE_LABEL: Record<string, string> = {
  plan: 'Strategy',
  video_idea: 'Video ideas',
  social_post: 'Marketing',
  research: 'Research deliverable',
  summary: 'Summary',
  competitor_analysis: 'Competitor analysis',
  script_outline: 'Script outline',
  thumbnail_concepts: 'Thumbnails + titles',
}

// Darken a hex colour for a subtle thumbnail gradient
function shade(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#111111'
  const n = parseInt(m[1], 16)
  const r = Math.max(0, ((n >> 16) & 255) - 45)
  const g = Math.max(0, ((n >> 8) & 255) - 45)
  const b = Math.max(0, (n & 255) - 45)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

export function OutputViewerModal({ output, onClose }: Props) {
  if (!output) return null

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(255,255,255,0.8)', zIndex: 60, padding: 20 }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff',
          width: 620,
          maxWidth: '92vw',
          maxHeight: '84vh',
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid #d4d4d4',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #ececec',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12,
        }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 9, letterSpacing: '0.1em', color: '#aaa', textTransform: 'uppercase', marginBottom: 5 }}>
              {TYPE_LABEL[output.type] ?? output.type} · {output.employee} · {output.timestamp}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111', lineHeight: 1.35 }}>
              {output.title}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              flexShrink: 0, fontSize: 13, color: '#aaa', background: 'none',
              border: 'none', cursor: 'pointer', padding: 4, fontFamily: 'inherit',
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1 }}>
          {/* Thumbnail gallery (marketing) */}
          {output.thumbnails && output.thumbnails.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 9, letterSpacing: '0.12em', color: '#bbb', marginBottom: 10 }}>
                GENERATED THUMBNAILS
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {output.thumbnails.map((t, i) => (
                  <div key={i} style={{ border: '1px solid #ececec' }}>
                    {/* 16:9 mock thumbnail */}
                    <div style={{
                      position: 'relative',
                      aspectRatio: '16 / 9',
                      background: `linear-gradient(135deg, ${t.bgColor} 0%, ${shade(t.bgColor)} 100%)`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden',
                    }}>
                      <span style={{
                        fontSize: 20, fontWeight: 900, lineHeight: 1.05,
                        color: '#fff', textAlign: 'center', padding: '0 10px',
                        textTransform: 'uppercase', letterSpacing: '-0.01em',
                        textShadow: '0 2px 8px rgba(0,0,0,0.55)',
                      }}>
                        {t.overlayText}
                      </span>
                    </div>
                    {/* caption */}
                    <div style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: 10.5, color: '#111', fontWeight: 600, marginBottom: 3 }}>
                        {t.mainVisual}
                      </div>
                      <div style={{ fontSize: 9, color: '#999', lineHeight: 1.5 }}>
                        {t.mood} · {t.whyItWorks}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{
            fontSize: 12.5,
            color: '#333',
            lineHeight: 1.75,
            whiteSpace: 'pre-wrap',
          }}>
            {output.content}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '11px 20px',
          borderTop: '1px solid #ececec',
          background: '#fff',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 9, color: '#bbb' }}>
            Generated by AI · {output.employee.toLowerCase()}/{output.type}.md
          </span>
        </div>
      </div>
    </div>
  )
}
