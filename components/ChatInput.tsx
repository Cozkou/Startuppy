'use client'

import { useState, useRef } from 'react'
import type { Output, ServerEvent } from '@/lib/types'
import type { ChannelStats } from '@/app/api/youtube/route'

interface Props {
  outputs: Output[]
  channelStats: ChannelStats | null
  onEvent: (event: ServerEvent) => void
  onActiveChange?: (active: boolean) => void
}

export function ChatInput({ outputs, channelStats, onEvent, onActiveChange }: Props) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer]     = useState<{ from: string; text: string } | null>(null)
  const [loading, setLoading]   = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const ask = async () => {
    if (!question.trim() || loading) return
    const q = question.trim()
    setQuestion('')
    setAnswer(null)
    setLoading(true)
    onActiveChange?.(true) // pause idle wandering so the CEO stays put

    const recentOutputs = outputs
      .slice(-4)
      .map(o => `[${o.employee}] ${o.title}:\n${o.content.slice(0, 200)}`)
      .join('\n\n')

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, recentOutputs: recentOutputs || undefined, channelStats: channelStats ?? undefined }),
      })
      if (!res.body) throw new Error('no stream')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6)) as ServerEvent
            if (event.type === 'chat_answer') {
              setAnswer({ from: event.from, text: event.text })
            } else if (event.type === 'error') {
              const quota = /quota|rate.?limit|429/i.test(event.message)
              setAnswer({
                from: 'System',
                text: quota
                  ? 'Marcus couldn\'t reply — the Gemini API quota was exceeded for this key. Check billing/limits and try again.'
                  : `Marcus couldn't reply: ${event.message}`,
              })
              // Reset the agents so they don't stay frozen mid-conversation
              onEvent({ type: 'employee_status', id: 'marcus', status: 'idle' })
              onEvent({ type: 'employee_status', id: 'dev', status: 'idle' })
            } else {
              onEvent(event)
            }
          } catch {}
        }
      }
    } catch {
      setAnswer({ from: 'System', text: 'Could not reach the team.' })
    } finally {
      setLoading(false)
      onActiveChange?.(false) // resume idle wandering
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>

      {/* You-are-the-intern banner */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 7,
        padding: '8px 18px',
        background: '#fff',
        borderBottom: '1px solid #f4f4f4',
      }}>
        <span style={{
          fontSize: 7, fontWeight: 500, letterSpacing: '0.1em',
          color: '#fff', background: '#111',
          padding: '1px 4px',
        }}>
          YOU
        </span>
        <span style={{ fontSize: 9, color: '#999' }}>
          You are <strong style={{ color: '#555', fontWeight: 600 }}>Dev</strong>, the intern — ask the CEO
        </span>
      </div>

      {/* Answer display */}
      {(answer || loading) && (
        <div style={{
          padding: '12px 18px',
          borderBottom: '1px solid #f4f4f4',
          background: '#fff',
          maxHeight: 220,
          overflowY: 'auto',
        }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 4, height: 4, background: '#999', animation: 'blink 0.8s step-end infinite' }} />
              <span style={{ fontSize: 9, color: '#aaa', letterSpacing: '0.06em' }}>
                You walk over to Marcus…
              </span>
            </div>
          ) : answer && (
            <div>
              <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.1em', marginBottom: 5 }}>
                {answer.from.toUpperCase()} RESPONDED
              </div>
              <div style={{ fontSize: 11, color: '#444', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                {answer.text}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Input row */}
      <div style={{ display: 'flex', alignItems: 'center', height: 42 }}>
        <input
          ref={inputRef}
          type="text"
          value={question}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && ask()}
          placeholder={loading ? 'waiting for Marcus…' : 'ask the CEO what to work on…'}
          disabled={loading}
          style={{
            flex: 1,
            height: '100%',
            border: 'none',
            outline: 'none',
            padding: '0 16px',
            fontSize: 10,
            fontFamily: 'inherit',
            background: 'transparent',
            color: loading ? '#bbb' : '#111',
          }}
        />
        <button
          onClick={ask}
          disabled={loading || !question.trim()}
          style={{
            height: '100%',
            padding: '0 16px',
            border: 'none',
            borderLeft: '1px solid #f0f0f0',
            background: 'none',
            cursor: loading || !question.trim() ? 'not-allowed' : 'pointer',
            fontSize: 14,
            color: question.trim() && !loading ? '#111' : '#ddd',
            fontFamily: 'inherit',
            transition: 'color 0.15s',
          }}
        >
          →
        </button>
      </div>
    </div>
  )
}
