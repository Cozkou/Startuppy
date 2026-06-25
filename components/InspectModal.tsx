'use client'

import { useState, useRef } from 'react'
import type { Employee, Output } from '@/lib/types'

interface Props {
  employee: Employee | null
  outputs: Output[]
  onClose: () => void
}

const SUGGESTED: Record<string, string[]> = {
  marcus: [
    'What\'s your call on Video 1 topic?',
    'Why this topic for 50k growth?',
    'What\'s blocking us right now?',
    'How confident are you in this week\'s plan?',
  ],
  yuki: [
    'What\'s the hook for Video 1?',
    'What retention risk are you worried about?',
    'How long will this video be?',
    'What B-roll do you need?',
  ],
  sofia: [
    'Which title has the best CTR?',
    'What thumbnail concept did you pick?',
    'When should we post?',
    'Who are our biggest competitors right now?',
  ],
  dev: [
    'What topics are trending this week?',
    'What did competitors post recently?',
    'What content gap did you find?',
    'What should our next video be about?',
  ],
}

export function InspectModal({ employee, outputs, onClose }: Props) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer]     = useState<string | null>(null)
  const [loading, setLoading]   = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  if (!employee) return null

  const ask = async () => {
    if (!question.trim() || loading) return
    setLoading(true)
    setAnswer(null)

    // Include this employee's outputs AND any other outputs as shared context
    const myOutputs = outputs
      .filter(o => o.employeeId === employee.id)
      .map(o => `[${o.employee}] ${o.title}:\n${o.content.slice(0, 300)}`)
    const otherOutputs = outputs
      .filter(o => o.employeeId !== employee.id)
      .slice(-3)
      .map(o => `[${o.employee}] ${o.title}:\n${o.content.slice(0, 150)}`)
    const ctx = [...myOutputs, ...otherOutputs].join('\n\n')

    try {
      const res  = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: employee.id, question: question.trim(), context: ctx || undefined }),
      })
      const data = await res.json() as { answer: string }
      setAnswer(data.answer)
    } catch {
      setAnswer('Error. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(2px)', zIndex: 50 }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          border: '1px solid #111',
          padding: 0,
          width: 480,
          maxWidth: '90vw',
          maxHeight: '80vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideIn 0.15s ease-out',
          boxShadow: '4px 4px 0 #e8e8e8',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '10px 14px',
          borderBottom: '1px solid #e8e8e8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em' }}>
              {employee.name.toUpperCase()}
            </span>
            <span style={{ fontSize: 9, color: '#999', marginLeft: 8 }}>
              {employee.role} · {employee.status}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ fontSize: 11, color: '#999', background: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* Suggested */}
        <div style={{ padding: '8px 14px', borderBottom: '1px solid #f0f0f0' }}>
          <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.12em', marginBottom: 6 }}>
            SUGGESTED
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {(SUGGESTED[employee.id] ?? SUGGESTED.marcus).map(q => (
              <button
                key={q}
                onClick={() => { setQuestion(q); inputRef.current?.focus() }}
                style={{
                  fontSize: 9,
                  color: '#555',
                  background: '#fafafa',
                  border: '1px solid #e8e8e8',
                  padding: '2px 6px',
                  cursor: 'pointer',
                  letterSpacing: '0.02em',
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div style={{ padding: '10px 14px', borderBottom: '1px solid #e8e8e8', display: 'flex', gap: 8 }}>
          <input
            ref={inputRef}
            type="text"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && ask()}
            placeholder="ask a question..."
            style={{
              flex: 1,
              fontSize: 11,
              border: '1px solid #ddd',
              padding: '5px 8px',
              outline: 'none',
              fontFamily: 'inherit',
              background: '#fafafa',
              color: '#111',
            }}
          />
          <button
            onClick={ask}
            disabled={loading || !question.trim()}
            style={{
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.1em',
              padding: '5px 14px',
              background: loading ? '#f0f0f0' : '#111',
              color: loading ? '#999' : '#fff',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {loading ? '...' : 'ASK'}
          </button>
        </div>

        {/* Answer */}
        <div className="flex-1 overflow-y-auto" style={{ padding: '12px 14px', minHeight: 80 }}>
          {loading && (
            <span style={{ fontSize: 10, color: '#bbb', animation: 'blink 0.8s step-end infinite' }}>
              thinking...
            </span>
          )}
          {answer && !loading && (
            <p style={{ fontSize: 11, color: '#333', lineHeight: 1.7, animation: 'fadeIn 0.3s ease-out' }}>
              {answer}
            </p>
          )}
          {!loading && !answer && (
            <span style={{ fontSize: 10, color: '#ddd' }}>—</span>
          )}
        </div>
      </div>
    </div>
  )
}
