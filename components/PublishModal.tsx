'use client'

import { useState } from 'react'
import type { VideoCandidate } from '@/lib/types'

interface Props {
  candidates: VideoCandidate[]
  onUpload: (candidate: VideoCandidate) => void
  onClose: () => void
}

const VIEW_GOAL = 2_000_000

function shade(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#111111'
  const n = parseInt(m[1], 16)
  const r = Math.max(0, ((n >> 16) & 255) - 45)
  const g = Math.max(0, ((n >> 8) & 255) - 45)
  const b = Math.max(0, (n & 255) - 45)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

export function PublishModal({ candidates, onUpload, onClose }: Props) {
  const [selectedId, setSelectedId] = useState<string>(candidates[0]?.id ?? '')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState<VideoCandidate | null>(null)

  const selected = candidates.find(c => c.id === selectedId) ?? null

  const handleUpload = () => {
    if (!selected) return
    setUploaded(selected)
    onUpload(selected)
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(255,255,255,0.82)', zIndex: 70, padding: 20 }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff',
          width: 720,
          maxWidth: '94vw',
          maxHeight: '88vh',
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
          <div>
            <div style={{ fontSize: 9, letterSpacing: '0.1em', color: '#aaa', textTransform: 'uppercase', marginBottom: 5 }}>
              Ready to publish · Marcus (CEO)
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111', lineHeight: 1.35 }}>
              {uploaded ? 'Video published' : 'Choose a video to publish'}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ flexShrink: 0, fontSize: 13, color: '#aaa', background: 'none', border: 'none', cursor: 'pointer', padding: 4, fontFamily: 'inherit' }}
          >
            ✕
          </button>
        </div>

        {uploaded ? (
          /* ── Upload success ─────────────────────────────────────────── */
          <div style={{ padding: '40px 30px', textAlign: 'center', overflowY: 'auto' }}>
            <div style={{
              width: 280, margin: '0 auto 22px', border: '1px solid #ececec',
            }}>
              <div style={{
                aspectRatio: '16 / 9',
                background: `linear-gradient(135deg, ${uploaded.thumbnail.bgColor} 0%, ${shade(uploaded.thumbnail.bgColor)} 100%)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{
                  fontSize: 26, fontWeight: 900, color: '#fff', textAlign: 'center',
                  padding: '0 12px', textTransform: 'uppercase', textShadow: '0 2px 8px rgba(0,0,0,0.55)',
                }}>
                  {uploaded.thumbnail.overlayText}
                </span>
              </div>
            </div>
            <div style={{ fontSize: 11, color: '#1a7f37', letterSpacing: '0.08em', marginBottom: 8 }}>
              ✓ PUBLISHED TO YOUTUBE
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#111', lineHeight: 1.4, marginBottom: 14, maxWidth: 460, marginLeft: 'auto', marginRight: 'auto' }}>
              {uploaded.title}
            </div>
            <div style={{ fontSize: 11, color: '#888', lineHeight: 1.6, marginBottom: 24 }}>
              Goal · {VIEW_GOAL.toLocaleString()} views — now tracking live in the channel panel.
            </div>
            <button
              onClick={onClose}
              style={{
                padding: '9px 22px', background: '#111', color: '#fff', border: 'none',
                fontSize: 11, letterSpacing: '0.06em', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {/* ── Candidate list ───────────────────────────────────────── */}
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {candidates.map(c => {
                const isSel = c.id === selectedId
                const isExp = c.id === expandedId
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    style={{
                      border: isSel ? '1px solid #111' : '1px solid #e4e4e4',
                      background: isSel ? '#fafafa' : '#fff',
                      cursor: 'pointer',
                      display: 'flex', flexDirection: 'column',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 14, padding: 12 }}>
                      {/* Thumbnail */}
                      <div style={{ width: 168, flexShrink: 0, border: '1px solid #ececec' }}>
                        <div style={{
                          aspectRatio: '16 / 9',
                          background: `linear-gradient(135deg, ${c.thumbnail.bgColor} 0%, ${shade(c.thumbnail.bgColor)} 100%)`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <span style={{
                            fontSize: 15, fontWeight: 900, color: '#fff', textAlign: 'center',
                            padding: '0 8px', textTransform: 'uppercase', lineHeight: 1.05,
                            textShadow: '0 2px 6px rgba(0,0,0,0.55)',
                          }}>
                            {c.thumbnail.overlayText}
                          </span>
                        </div>
                      </div>
                      {/* Info */}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          {/* radio */}
                          <span style={{
                            marginTop: 3, width: 12, height: 12, borderRadius: '50%', flexShrink: 0,
                            border: isSel ? '4px solid #111' : '1px solid #ccc', background: '#fff',
                          }} />
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#111', lineHeight: 1.35 }}>
                            {c.title}
                          </div>
                        </div>
                        <div style={{ fontSize: 10, color: '#999', margin: '6px 0 8px', paddingLeft: 20 }}>
                          ~{c.projectedViews.toLocaleString()} projected views · {c.thumbnail.mood}
                        </div>
                        <div style={{ fontSize: 11, color: '#555', lineHeight: 1.6, paddingLeft: 20,
                          display: '-webkit-box', WebkitLineClamp: isExp ? 99 : 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {c.description}
                        </div>
                        <button
                          onClick={e => { e.stopPropagation(); setExpandedId(isExp ? null : c.id) }}
                          style={{
                            marginTop: 8, marginLeft: 20, padding: 0, background: 'none', border: 'none',
                            color: '#111', fontSize: 10, letterSpacing: '0.04em', cursor: 'pointer',
                            fontFamily: 'inherit', textDecoration: 'underline',
                          }}
                        >
                          {isExp ? 'Hide details' : 'Title · description · hook · script'}
                        </button>
                      </div>
                    </div>

                    {/* Expanded details */}
                    {isExp && (
                      <div style={{ borderTop: '1px solid #ececec', padding: '12px 14px', background: '#fff' }}>
                        <Detail label="HOOK" body={c.hook} />
                        <Detail label="SCRIPT OUTLINE" body={c.scriptOutline} mono />
                        <Detail label="THUMBNAIL" body={`${c.thumbnail.overlayText} — ${c.thumbnail.mainVisual}\n${c.thumbnail.whyItWorks}`} />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 20px', borderTop: '1px solid #ececec',
              display: 'flex', alignItems: 'center', gap: 12,
            }}>
              <span style={{ fontSize: 10, color: '#999', minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selected ? `Selected · ${selected.title}` : 'Select a video'}
              </span>
              <button
                onClick={handleUpload}
                disabled={!selected}
                style={{
                  flexShrink: 0,
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  padding: '9px 20px', background: selected ? '#111' : '#ccc', color: '#fff',
                  border: 'none', fontSize: 11.5, letterSpacing: '0.06em',
                  cursor: selected ? 'pointer' : 'default', fontFamily: 'inherit',
                }}
              >
                <span style={{ fontSize: 12 }}>▲</span> Upload
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Detail({ label, body, mono }: { label: string; body: string; mono?: boolean }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 8, letterSpacing: '0.12em', color: '#bbb', marginBottom: 5 }}>{label}</div>
      <div style={{
        fontSize: 11.5, color: '#333', lineHeight: 1.7, whiteSpace: 'pre-wrap',
        fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
      }}>
        {body}
      </div>
    </div>
  )
}
