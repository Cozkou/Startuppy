'use client'

import { useEffect, useRef } from 'react'
import type { ConversationMessage, EmployeeId } from '@/lib/types'

interface Props {
  messages: ConversationMessage[]
}

const ROLE: Record<EmployeeId, string> = {
  marcus: 'CEO',
  yuki:   'Editor',
  sofia:  'Marketing',
  dev:    'Intern',
}

export function AgentConvFeed({ messages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '4px 0', display: 'flex', flexDirection: 'column' }}>
        {messages.length === 0 ? (
          <div style={{ padding: '14px 18px', fontSize: 10, color: '#ccc', lineHeight: 1.7 }}>
            Agents will start talking here as they collaborate.
          </div>
        ) : (
          messages.map(msg => {
            const isToAll = msg.toId === 'all'
            return (
              <div
                key={msg.id}
                style={{ padding: '9px 18px', borderBottom: '1px solid #f4f4f4' }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: '#111' }}>
                    {msg.from}
                  </span>
                  <span style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.04em' }}>
                    {ROLE[msg.fromId] ?? ''} → {isToAll ? 'team' : msg.to}
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: 8, color: '#ccc', fontVariantNumeric: 'tabular-nums' }}>
                    {msg.time}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: '#444', lineHeight: 1.55 }}>
                  {msg.message}
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
