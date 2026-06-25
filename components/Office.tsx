'use client'

import { useRef, useState, useEffect } from 'react'
import type { Employee } from '@/lib/types'
import { PixelEmployee } from './PixelEmployee'

interface Props {
  employees: Record<string, Employee>
  phase: string
  onEmployeeClick: (employee: Employee) => void
  fast?: boolean
}

// Map natural dimensions
const MAP_W = 1024
const MAP_H = 819

export function Office({ employees, phase, onEmployeeClick, fast = false }: Props) {
  const outerRef = useRef<HTMLDivElement>(null)
  const mapRef   = useRef<HTMLDivElement>(null)
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = mapRef.current
    if (!el) return
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setMapSize({ width, height })
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    // Outer: full column height, clips overflow (the crop effect)
    <div
      ref={outerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#f6f6f6',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Map area: fills ~88% of height, sides overflow and get clipped */}
      <div style={{
        position: 'relative',
        width: '100%',
        // Take up most of the height, leaving a strip at the bottom
        height: 'calc(100% - 52px)',
        overflow: 'hidden',
        flexShrink: 0,
      }}>
        {/*
          Inner map div: height = 100% of parent, width = proportionally wider
          so the sides extend past the container edges → cropped by overflow:hidden.
          Characters are positioned inside this div as % of the full map.
        */}
        <div
          ref={mapRef}
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            height: '100%',
            // Width = height × (map aspect ratio) — always wider than container
            width: `calc(100% * ${MAP_W / MAP_H})`,
            minWidth: '100%',
          }}
        >
          <img
            src="/office-map.png"
            alt="Office"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              imageRendering: 'pixelated',
              userSelect: 'none',
              pointerEvents: 'none',
              display: 'block',
            }}
            draggable={false}
          />

          {/* Phase label */}
          {phase && phase !== 'idle' && (
            <div style={{
              position: 'absolute',
              top: 10,
              left: 10,
              background: '#fff',
              border: '1px solid #dcdcdc',
              color: '#888',
              fontSize: 8,
              letterSpacing: '0.14em',
              padding: '3px 8px',
              zIndex: 30,
            }}>
              {phase.replace(/_/g, ' ').toUpperCase()}
            </div>
          )}

          {/* Overnight generating overlay */}
          {phase === 'deep_work' && (
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(255,255,255,0.4)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              zIndex: 20,
              pointerEvents: 'none',
            }}>
              <div style={{
                background: '#fff',
                border: '1px solid #dcdcdc',
                padding: '16px 28px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}>
                <div style={{ fontSize: 9, letterSpacing: '0.18em', color: '#111', fontWeight: 600 }}>
                  OVERNIGHT CYCLE
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {['Marcus', 'Yuki', 'Sofia', 'Dev'].map((name, i) => (
                    <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                      <div style={{
                        width: 5, height: 5, background: '#111',
                        animation: `blink 1.2s step-end ${i * 0.3}s infinite`,
                      }} />
                      <span style={{ fontSize: 7, color: '#aaa', letterSpacing: '0.06em' }}>{name}</span>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.08em' }}>
                  generating content…
                </div>
              </div>
            </div>
          )}

          {/* Characters */}
          {mapSize.width > 0 && Object.values(employees).map(emp => (
            <PixelEmployee
              key={emp.id}
              employee={emp}
              onClick={onEmployeeClick}
              mapWidth={mapSize.width}
              mapHeight={mapSize.height}
              fast={fast}
            />
          ))}
        </div>
      </div>

      {/* Bottom strip */}
      <div style={{
        height: 52,
        borderTop: '1px solid #e8e8e8',
        background: '#fff',
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: 20,
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 9, color: '#bbb', letterSpacing: '0.1em' }}>
          PIXELPULSE STUDIOS
        </span>
        <span style={{ fontSize: 9, color: '#ddd' }}>·</span>
        <span style={{ fontSize: 9, color: '#ccc' }}>
          click any employee to inspect
        </span>
      </div>
    </div>
  )
}
