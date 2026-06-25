'use client'

import { useState, useEffect } from 'react'
import type { TaskEntry, Employee, EmployeeId, Output } from '@/lib/types'

interface Props {
  tasks: TaskEntry[]
  employees: Record<string, Employee>
  outputs?: Output[]
  onRunTask?: (task: TaskEntry) => void
  runningTaskId?: string | null
  onViewOutput?: (output: Output) => void
  onCompleteTask?: (taskId: string) => void
  focusEmployee?: EmployeeId
  focusKey?: number
}

const ORDER: EmployeeId[] = ['marcus', 'yuki', 'sofia', 'dev']

const ROLE: Record<EmployeeId, string> = {
  marcus: 'CEO',
  yuki:   'Editor',
  sofia:  'Marketing',
  dev:    'Intern',
}

const statusColor = (s: string) => {
  if (s === 'complete') return '#111'
  if (s === 'working')  return '#888'
  return '#d4d4d4'
}

export function TaskBoard({ tasks, employees, outputs = [], onRunTask, runningTaskId, onViewOutput, onCompleteTask, focusEmployee, focusKey }: Props) {
  const [selected, setSelected] = useState<EmployeeId>('marcus')

  // Jump to an employee's tab when a new task is assigned to them
  useEffect(() => {
    if (focusEmployee && focusKey) setSelected(focusEmployee)
  }, [focusEmployee, focusKey])

  // Group all accumulated tasks by employee
  const byEmployee = ORDER.reduce<Record<EmployeeId, TaskEntry[]>>((acc, id) => {
    acc[id] = tasks.filter(t => t.employeeId === id)
    return acc
  }, { marcus: [], yuki: [], sofia: [], dev: [] })

  const selectedTasks = byEmployee[selected]
  const liveStatus = employees[selected]?.status ?? 'idle'
  const isActive = liveStatus === 'working' || liveStatus === 'thinking' || liveStatus === 'meeting'

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>

      {/* ── Employee tabs ───────────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid #ebebeb',
      }}>
        {ORDER.map(id => {
          const count = byEmployee[id].length
          const isSelected = selected === id
          const live = employees[id]?.status ?? 'idle'
          const alive = live === 'working' || live === 'thinking' || live === 'meeting' || live === 'speaking'

          return (
            <button
              key={id}
              onClick={() => setSelected(id)}
              style={{
                flex: 1,
                padding: '9px 4px 8px',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                borderBottom: isSelected ? '2px solid #111' : '2px solid transparent',
                marginBottom: -1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
              }}
            >
              {/* Status dot */}
              <div style={{
                width: 4,
                height: 4,
                background: alive ? '#111' : count > 0 ? '#bbb' : '#e2e2e2',
                transition: 'background 0.3s',
              }} />
              {/* Name */}
              <span style={{
                fontSize: 9,
                fontWeight: isSelected ? 600 : 400,
                color: isSelected ? '#111' : '#aaa',
                letterSpacing: '0.04em',
                transition: 'all 0.15s',
              }}>
                {employees[id]?.name ?? id}
              </span>
              {/* Task count badge */}
              {count > 0 && (
                <span style={{
                  fontSize: 7, fontWeight: 500,
                  color: isSelected ? '#888' : '#cbcbcb',
                  letterSpacing: '0.05em',
                  fontVariantNumeric: 'tabular-nums',
                }}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Task list for selected employee ────────────────────────── */}
      <div style={{ minHeight: 80, maxHeight: 260, overflowY: 'auto' }}>

        {/* Live status bar */}
        <div style={{
          padding: '7px 14px 6px',
          borderBottom: '1px solid #f4f4f4',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: '#fff',
        }}>
          <div style={{
            width: 5,
            height: 5,
            background: isActive ? '#111' : '#e2e2e2',
            flexShrink: 0,
          }} />
          <span style={{ fontSize: 8, letterSpacing: '0.1em', color: isActive ? '#555' : '#bbb' }}>
            {isActive
              ? liveStatus === 'meeting' ? 'IN MEETING'
                : liveStatus === 'thinking' ? 'THINKING'
                : 'WORKING'
              : selectedTasks.length > 0 ? 'IDLE' : 'WAITING'}
          </span>
          <span style={{ marginLeft: 'auto', fontSize: 8, color: '#ccc', letterSpacing: '0.08em' }}>
            {ROLE[selected]}
          </span>
        </div>

        {selectedTasks.length === 0 ? (
          <div style={{ padding: '14px', fontSize: 9, color: '#ddd', textAlign: 'center' }}>
            No tasks yet
          </div>
        ) : (
          selectedTasks.map((entry, i) => {
            const isLast = i === selectedTasks.length - 1
            const dotColor = statusColor(entry.status)
            const isRunning = !!entry.id && runningTaskId === entry.id
            const canRun = !!entry.actionable && !!entry.id && entry.status !== 'complete' && !!onRunTask
            const canComplete = !!entry.id && entry.status !== 'complete' && !isRunning && !!onCompleteTask
            const resultOutput = entry.id ? outputs.find(o => o.taskId === entry.id) : undefined
            const thumbs = resultOutput?.thumbnails

            return (
              <div
                key={i}
                style={{
                  padding: '11px 16px',
                  borderBottom: '1px solid #f7f7f7',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                  background: isLast && isActive ? '#fafafa' : 'transparent',
                  animation: isLast ? 'slideIn 0.18s ease-out' : undefined,
                }}
              >
                {/* Timeline dot + line */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, paddingTop: 3 }}>
                  <div style={{
                    width: 6,
                    height: 6,
                    background: dotColor,
                    flexShrink: 0,
                    transition: 'background 0.3s',
                  }} />
                  {i < selectedTasks.length - 1 && (
                    <div style={{ width: 1, flex: 1, minHeight: 12, background: '#f0f0f0', marginTop: 3 }} />
                  )}
                </div>

                {/* Task content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 11,
                    color: entry.status === 'complete' ? '#666' : isLast ? '#111' : '#888',
                    lineHeight: 1.5,
                    fontWeight: isLast ? 500 : 400,
                    textDecoration: entry.status === 'complete' && !isLast ? 'line-through' : 'none',
                    textDecorationColor: '#ccc',
                  }}>
                    {entry.task}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 8, letterSpacing: '0.09em', color: dotColor }}>
                    {isRunning ? 'AI WORKING…'
                      : entry.status === 'complete' ? 'DONE'
                      : entry.status === 'working' ? 'IN PROGRESS'
                      : 'QUEUED'}
                  </div>

                  {/* Thumbnail preview strip (marketing) */}
                  {thumbs && thumbs.length > 0 && (
                    <button
                      onClick={() => onViewOutput?.(resultOutput!)}
                      style={{
                        marginTop: 8, display: 'flex', gap: 5, padding: 0,
                        border: 'none', background: 'none', cursor: onViewOutput ? 'pointer' : 'default',
                      }}
                    >
                      {thumbs.slice(0, 4).map((t, ti) => (
                        <span key={ti} style={{
                          width: 46, height: 26,
                          background: t.bgColor || '#222',
                          border: '1px solid #d4d4d4',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          overflow: 'hidden',
                        }}>
                          <span style={{
                            fontSize: 5.5, fontWeight: 800, lineHeight: 1,
                            color: '#fff', textAlign: 'center', padding: '0 2px',
                            textShadow: '0 1px 2px rgba(0,0,0,0.6)', textTransform: 'uppercase',
                          }}>
                            {t.overlayText}
                          </span>
                        </span>
                      ))}
                    </button>
                  )}

                  {/* Action buttons */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {canRun && (
                      <button
                        onClick={() => !isRunning && onRunTask!(entry)}
                        disabled={isRunning || !!runningTaskId}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          padding: '6px 12px',
                          fontSize: 9, fontWeight: 500, letterSpacing: '0.06em',
                          textTransform: 'uppercase', fontFamily: 'inherit',
                          color: isRunning ? '#888' : '#fff',
                          background: isRunning ? '#f4f4f4' : '#111',
                          border: '1px solid #111', borderRadius: 2,
                          cursor: isRunning || runningTaskId ? 'default' : 'pointer',
                          opacity: !isRunning && runningTaskId ? 0.4 : 1,
                          transition: 'all 0.15s',
                        }}
                      >
                        {isRunning ? 'AI is doing this…' : 'Do with AI'}
                      </button>
                    )}

                    {canComplete && (
                      <button
                        onClick={() => onCompleteTask!(entry.id!)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '6px 11px',
                          fontSize: 9, fontWeight: 500, letterSpacing: '0.06em',
                          textTransform: 'uppercase', fontFamily: 'inherit',
                          color: '#111', background: '#fff',
                          border: '1px solid #d4d4d4', borderRadius: 2,
                          cursor: 'pointer',
                        }}
                      >
                        Do manually
                      </button>
                    )}

                    {resultOutput && onViewOutput && (
                      <button
                        onClick={() => onViewOutput(resultOutput)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '6px 11px',
                          fontSize: 9, fontWeight: 500, letterSpacing: '0.06em',
                          textTransform: 'uppercase', fontFamily: 'inherit',
                          color: '#111', background: '#fff',
                          border: '1px solid #d4d4d4', borderRadius: 2,
                          cursor: 'pointer',
                        }}
                      >
                        {thumbs && thumbs.length > 0 ? 'View thumbnails →' : 'View result →'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
