'use client'

import { useEffect, useRef, useState, useLayoutEffect } from 'react'
import type { Employee } from '@/lib/types'

export interface Rect { x0: number; y0: number; x1: number; y1: number }
type Pt = { x: number; y: number }

interface Props {
  employee: Employee
  onClick: (employee: Employee) => void
  mapWidth: number
  mapHeight: number
  fast?: boolean
  obstacle?: Rect   // forbidden rectangle (the centre table) in map %
}

type Direction = 'down' | 'up' | 'left' | 'right'

const CHAR_HEIGHT_RATIO = 0.11
const EPS = 0.15           // % distance at which we consider a target reached
const SPEED_NORMAL = 24    // % of map traversed per second (idle / manual)
const SPEED_FAST   = 115   // overnight cycle — same motion, way faster

// ── Obstacle-aware cardinal pathing around a single rectangle ──────────────
const hSeg = (y: number, xa: number, xb: number, r: Rect) =>
  y > r.y0 && y < r.y1 && Math.max(xa, xb) > r.x0 && Math.min(xa, xb) < r.x1
const vSeg = (x: number, ya: number, yb: number, r: Rect) =>
  x > r.x0 && x < r.x1 && Math.max(ya, yb) > r.y0 && Math.min(ya, yb) < r.y1

// Returns the list of waypoints (last one is the target) that avoid the rect.
function planPath(s: Pt, e: Pt, r?: Rect): Pt[] {
  if (!r) return [e]
  // 1) horizontal-first L (the stepper already moves H then V) — direct if clear
  if (!hSeg(s.y, s.x, e.x, r) && !vSeg(e.x, s.y, e.y, r)) return [e]
  // 2) vertical-first L
  if (!vSeg(s.x, s.y, e.y, r) && !hSeg(e.y, s.x, e.x, r)) return [{ x: s.x, y: e.y }, e]
  // 3) detour over the top or under the bottom of the table
  const PAD = 3
  const topY = r.y0 - PAD, botY = r.y1 + PAD
  const yy = (Math.abs(s.y - topY) + Math.abs(e.y - topY)) <= (Math.abs(s.y - botY) + Math.abs(e.y - botY)) ? topY : botY
  return [{ x: s.x, y: yy }, { x: e.x, y: yy }, e]
}

export function PixelEmployee({ employee, onClick, mapWidth, mapHeight, fast = false, obstacle }: Props) {
  const [direction,  setDirection]  = useState<Direction>('down')
  const [walkFrame,  setWalkFrame]  = useState(0)
  const [isMoving,   setIsMoving]   = useState(false)
  const [displayMsg, setDisplayMsg] = useState<string | null>(null)

  const rootRef        = useRef<HTMLDivElement>(null)
  const posRef         = useRef({ x: employee.currentPosition.x, y: employee.currentPosition.y })
  const targetRef      = useRef({ x: employee.currentPosition.x, y: employee.currentPosition.y })
  const queueRef       = useRef<Pt[]>([])
  const obstacleRef    = useRef<Rect | undefined>(obstacle)
  const fastRef        = useRef(fast)
  const dirRef         = useRef<Direction>('down')
  const runningRef     = useRef(false)
  const rafRef         = useRef<number | null>(null)
  const lastTsRef      = useRef<number | null>(null)
  const walkTimerRef   = useRef<ReturnType<typeof setInterval> | null>(null)
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { fastRef.current = fast }, [fast])
  useEffect(() => { obstacleRef.current = obstacle }, [obstacle])

  // Write current position straight to the DOM (no React re-render per frame)
  const applyDom = () => {
    const el = rootRef.current
    if (el) {
      el.style.left = `${posRef.current.x}%`
      el.style.top  = `${posRef.current.y}%`
    }
  }

  const setDir = (d: Direction) => {
    if (dirRef.current !== d) { dirRef.current = d; setDirection(d) }
  }

  // Position the sprite before first paint (avoids a flash at 0,0)
  useLayoutEffect(() => { applyDom() }, [])

  // ── Continuous, small-step movement along a table-avoiding path ─────────
  useEffect(() => {
    targetRef.current = { x: employee.currentPosition.x, y: employee.currentPosition.y }
    queueRef.current = planPath(posRef.current, targetRef.current, obstacleRef.current)

    const finish = () => {
      runningRef.current = false
      rafRef.current = null
      lastTsRef.current = null
      setIsMoving(false)
    }

    const step = (ts: number) => {
      const last = lastTsRef.current ?? ts
      const dt = Math.min((ts - last) / 1000, 0.05) // clamp big gaps (tab switch)
      lastTsRef.current = ts

      const cur = posRef.current
      let wp = queueRef.current[0]
      if (!wp) { applyDom(); finish(); return }

      let dx = wp.x - cur.x
      let dy = wp.y - cur.y

      // Snap through any waypoints we've effectively reached
      while (Math.abs(dx) <= EPS && Math.abs(dy) <= EPS) {
        cur.x = wp.x; cur.y = wp.y
        queueRef.current.shift()
        wp = queueRef.current[0]
        if (!wp) { applyDom(); finish(); return }
        dx = wp.x - cur.x; dy = wp.y - cur.y
      }

      const dist = (fastRef.current ? SPEED_FAST : SPEED_NORMAL) * dt

      // Cardinal: close the horizontal gap first, then the vertical one
      if (Math.abs(dx) > EPS) {
        cur.x += Math.sign(dx) * Math.min(Math.abs(dx), dist)
        setDir(dx > 0 ? 'right' : 'left')
      } else {
        cur.y += Math.sign(dy) * Math.min(Math.abs(dy), dist)
        setDir(dy > 0 ? 'down' : 'up')
      }

      applyDom()
      rafRef.current = requestAnimationFrame(step)
    }

    const needsMove = queueRef.current.some(
      p => Math.abs(p.x - posRef.current.x) > EPS || Math.abs(p.y - posRef.current.y) > EPS,
    )

    if (needsMove && !runningRef.current) {
      runningRef.current = true
      lastTsRef.current = null
      setIsMoving(true)
      rafRef.current = requestAnimationFrame(step)
    }
  }, [employee.currentPosition.x, employee.currentPosition.y])

  // Cleanup the rAF loop on unmount
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }, [])

  // Walk-bob frame counter (faster cadence during the overnight cycle)
  useEffect(() => {
    if (walkTimerRef.current) clearInterval(walkTimerRef.current)
    if (isMoving || employee.status === 'walking') {
      walkTimerRef.current = setInterval(() => setWalkFrame(f => (f + 1) % 4), fast ? 80 : 150)
    } else {
      setWalkFrame(0)
    }
    return () => { if (walkTimerRef.current) clearInterval(walkTimerRef.current) }
  }, [isMoving, employee.status, fast])

  // Chat bubble
  useEffect(() => {
    if (employee.message) {
      setDisplayMsg(employee.message)
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
      bubbleTimerRef.current = setTimeout(() => setDisplayMsg(null), 5500)
    }
    return () => { if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current) }
  }, [employee.message])

  const isPlayer = employee.id === 'dev' // the user plays as the intern

  // The sprite art faces a fixed way — flip horizontally for the other direction.
  const facing: Direction = isMoving ? direction : (employee.status === 'idle' ? 'down' : direction)
  const spriteFile = facing === 'left' ? 'right' : facing
  const flipX      = facing === 'right'

  const isActuallyMoving = isMoving || employee.status === 'walking'
  const isActive   = employee.status === 'working' || employee.status === 'thinking' || employee.status === 'meeting'
  const charH      = Math.max(44, Math.round(mapHeight * CHAR_HEIGHT_RATIO))
  const bobY       = isActuallyMoving ? (walkFrame % 2 === 0 ? -3 : 1) : 0

  void mapWidth

  return (
    <div
      ref={rootRef}
      className="absolute flex flex-col items-center cursor-pointer select-none group"
      style={{
        // left/top are written imperatively each frame (see applyDom)
        transform: 'translate(-50%, -100%)',
        zIndex: 20,
        willChange: 'left, top',
      }}
      onClick={() => onClick(employee)}
    >
      {/* Chat bubble */}
      {displayMsg && (
        <div
          className="absolute bottom-full"
          style={{
            left: '50%',
            transform: 'translateX(-50%)',
            marginBottom: 8,
            // Explicit width — the parent div is only as wide as the name tag,
            // so without this the bubble collapses to one word per line.
            width: 210,
            background: '#fff',
            border: '1px solid #d4d4d4',
            borderRadius: 2,
            color: '#333',
            fontSize: 11,
            fontWeight: 400,
            fontFamily: 'inherit',
            lineHeight: 1.5,
            padding: '8px 11px',
            textAlign: 'center',
            whiteSpace: 'normal',
            zIndex: 30,
          }}
        >
          {/* speaker chip */}
          <div style={{
            fontSize: 8,
            fontWeight: 600,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: '#aaa',
            marginBottom: 3,
          }}>
            {employee.name}
          </div>
          {displayMsg}
          {/* tail */}
          <span style={{
            position: 'absolute',
            bottom: -7,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 0, height: 0,
            borderLeft: '7px solid transparent',
            borderRight: '7px solid transparent',
            borderTop: '7px solid #d4d4d4',
          }} />
          <span style={{
            position: 'absolute',
            bottom: -5,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 0, height: 0,
            borderLeft: '5px solid transparent',
            borderRight: '5px solid transparent',
            borderTop: '6px solid #fff',
          }} />
        </div>
      )}

      {/* Name + role tag — sterile white, positioned UNDER the body */}
      <div style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        marginTop: 4,
        background: '#fff',
        border: '1px solid #dcdcdc',
        padding: '2px 7px',
        textAlign: 'center',
        whiteSpace: 'nowrap',
      }}>
        {isPlayer && (
          <div style={{
            position: 'absolute',
            top: -7, right: -7,
            background: '#111',
            color: '#fff',
            fontSize: 7,
            fontWeight: 500,
            letterSpacing: '0.08em',
            padding: '1px 4px',
          }}>
            YOU
          </div>
        )}
        <div style={{ fontSize: 9, fontWeight: 600, color: '#111', letterSpacing: '0.04em' }}>
          {employee.name}
        </div>
        <div style={{ fontSize: 7.5, color: '#999', letterSpacing: '0.03em' }}>
          {employee.role}
        </div>
      </div>

      {/* Sprite */}
      <div style={{
        height: charH,
        display: 'flex',
        alignItems: 'flex-end',
        transform: `translateY(${bobY}px) scaleX(${flipX ? -1 : 1})`,
        transition: 'transform 0.08s linear',
        animation: isActive ? 'workBob 1.6s ease-in-out infinite alternate' : undefined,
      }}>
        <img
          src={`/characters/${employee.id}/${spriteFile}.png`}
          alt={employee.name}
          style={{
            height: charH,
            width: 'auto',
            imageRendering: 'pixelated',
            userSelect: 'none',
            pointerEvents: 'none',
            display: 'block',
          }}
          draggable={false}
        />
      </div>

      {/* Hover ring — agent colour */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ outline: '1px solid #bbb', outlineOffset: 3 }}
      />
    </div>
  )
}
