'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { Office } from '@/components/Office'
import { ChannelOverview } from '@/components/ChannelOverview'
import { AgentConvFeed } from '@/components/AgentConvFeed'
import { ChatInput } from '@/components/ChatInput'
import { TaskBoard } from '@/components/TaskBoard'
import { InspectModal } from '@/components/InspectModal'
import { OutputViewerModal } from '@/components/OutputViewerModal'
import { PublishModal } from '@/components/PublishModal'
import { BackgroundMusic } from '@/components/BackgroundMusic'
import { EMPLOYEES } from '@/lib/employees'
import type {
  Employee, EmployeeId, LogEntry, Output, ConversationMessage,
  TaskEntry, ServerEvent, CyclePhase, VideoCandidate,
} from '@/lib/types'
import type { ChannelStats } from '@/app/api/youtube/route'

// Panel header — clear, prominent title so each panel is obvious
function PanelHeader({ label }: { label: string; accent?: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center',
      padding: '14px 18px 12px',
      background: '#fff',
      borderBottom: '1px solid #ececec',
    }}>
      <span style={{ fontSize: 14, letterSpacing: '0.02em', color: '#111', fontWeight: 600 }}>
        {label}
      </span>
    </div>
  )
}

// Decorative skip buttons — present for the media-player feel, intentionally inert
function TransportButton({ kind }: { kind: 'rewind' | 'forward' }) {
  const Tri = ({ flip }: { flip?: boolean }) => (
    <span style={{
      width: 0, height: 0,
      borderTop: '3.5px solid transparent',
      borderBottom: '3.5px solid transparent',
      [flip ? 'borderRight' : 'borderLeft']: '6px solid #c4c4c4',
    } as React.CSSProperties} />
  )
  return (
    <button
      aria-hidden
      tabIndex={-1}
      style={{
        width: 22, height: 22, borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1,
        border: 'none', background: 'transparent',
        cursor: 'default',
      }}
    >
      {kind === 'rewind' ? <><Tri flip /><Tri flip /></> : <><Tri /><Tri /></>}
    </button>
  )
}

// ── Per-employee wander zones (one corner region each) ──────────────────────
// Each agent roams only its own quadrant so sprites — and their chat bubbles —
// never bunch up. All spots avoid the centre table (x 38-62, y 37-61).
const WANDER_ZONES: Record<EmployeeId, { x: number; y: number }[]> = {
  marcus: [ { x: 22, y: 34 }, { x: 16, y: 30 }, { x: 30, y: 28 }, { x: 18, y: 46 }, { x: 31, y: 34 } ], // top-left
  sofia:  [ { x: 76, y: 34 }, { x: 84, y: 30 }, { x: 70, y: 28 }, { x: 82, y: 46 }, { x: 69, y: 34 } ], // top-right
  yuki:   [ { x: 22, y: 69 }, { x: 16, y: 66 }, { x: 30, y: 72 }, { x: 18, y: 56 }, { x: 31, y: 66 } ], // bottom-left
  dev:    [ { x: 76, y: 69 }, { x: 84, y: 66 }, { x: 70, y: 72 }, { x: 82, y: 56 }, { x: 69, y: 66 } ], // bottom-right
}

// ── Idle phrases per agent ───────────────────────────────────────────────────
const IDLE_PHRASES: Record<EmployeeId, string[]> = {
  marcus: [
    'Analytics are looking interesting.',
    'We need to move these numbers.',
    'Thinking about the 50k target...',
    'Competitor just dropped a video.',
    'Data doesn\'t lie.',
    'What\'s blocking the upload pipeline?',
    'We\'re behind on Video 1.',
  ],
  yuki: [
    'That hook needs to be tighter.',
    'First 10 seconds makes or breaks it.',
    'Got a concept for the B-roll...',
    'Pacing on the last cut felt slow.',
    'The colour grade needs work.',
    'I need more time on the intro.',
    'Sound design is off in section 3.',
  ],
  sofia: [
    'CTR is up 0.3% this week.',
    'Thumbnail A is crushing Thumbnail B.',
    'There\'s a content gap we can own.',
    'Best post time is Thursday 2pm.',
    'Checking what competitors are titling.',
    'I have 3 headline ideas. Running tests.',
    'The algorithm loves consistency.',
  ],
  dev: [
    'Running the weekly trend report...',
    'Found something interesting in the data.',
    'Should I flag this to Marcus?',
    'Reddit thread in our niche is blowing up.',
    'Compiling research right now.',
    'There\'s a topic gap nobody\'s covering.',
    'Checking YouTube trending in AI...',
  ],
}

// ── Idle conversation pairs ──────────────────────────────────────────────────
const IDLE_CONVOS: Array<{ from: EmployeeId; to: EmployeeId | 'all'; message: string }> = [
  { from: 'marcus', to: 'dev',    message: 'Dev — anything new in the trending data today?' },
  { from: 'dev',    to: 'marcus', message: 'Yeah — AI agent tools are spiking. Might be worth a video.' },
  { from: 'sofia',  to: 'yuki',   message: 'Yuki, what\'s the estimated runtime on the next edit?' },
  { from: 'yuki',   to: 'sofia',  message: '12 minutes. I\'m tightening the middle section.' },
  { from: 'marcus', to: 'sofia',  message: 'Sofia — how\'s the thumbnail performing on the last drop?' },
  { from: 'sofia',  to: 'marcus', message: 'CTR is at 4.8%. Above average. Keeping it.' },
  { from: 'dev',    to: 'yuki',   message: 'Yuki, the comments are asking for a follow-up video.' },
  { from: 'yuki',   to: 'dev',    message: 'I saw. Already roughing out a sequel outline.' },
  { from: 'marcus', to: 'all',    message: 'Let\'s make sure Video 1 is locked before end of day.' },
  { from: 'sofia',  to: 'all',    message: 'Heads up — a competitor just posted on the same topic.' },
]

export default function HomePage() {
  const [employees,    setEmployees]    = useState<Record<string, Employee>>(JSON.parse(JSON.stringify(EMPLOYEES)))
  const [logs,         setLogs]         = useState<LogEntry[]>([])
  const [outputs,      setOutputs]      = useState<Output[]>([])
  const [convos,       setConvos]       = useState<ConversationMessage[]>([])
  const [tasks,        setTasks]        = useState<TaskEntry[]>([])
  const [phase,        setPhase]        = useState<CyclePhase>('idle')
  const [ytStats,      setYtStats]      = useState<ChannelStats | null>(null)
  const [cycleState,   setCycleState]   = useState<'idle' | 'running' | 'complete'>('idle')
  const [inspected,    setInspected]    = useState<Employee | null>(null)
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null)
  const [viewedOutput, setViewedOutput] = useState<Output | null>(null)
  const [chatActive,   setChatActive]   = useState(false)
  const [taskFocus,    setTaskFocus]    = useState<{ id: EmployeeId; key: number }>({ id: 'marcus', key: 0 })
  const [candidates,   setCandidates]   = useState<VideoCandidate[]>([])
  const [publishOpen,  setPublishOpen]  = useState(false)
  const [publishedVideo, setPublishedVideo] = useState<{ title: string; views: number } | null>(null)

  const eid = useRef(0); const oid = useRef(0); const cid = useRef(0)
  const idleConvoIdx = useRef(0)
  const candidatesRef = useRef<VideoCandidate[]>([])
  const viewsTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  // Publish a chosen video: track its views climbing toward the 2M goal
  const publishVideo = (c: VideoCandidate) => {
    if (viewsTimer.current) clearInterval(viewsTimer.current)
    const target = Math.max(Math.round(c.projectedViews) || 0, 1000)
    setPublishedVideo({ title: c.title, views: 0 })
    const start = Date.now()
    const dur = 5200
    viewsTimer.current = setInterval(() => {
      const t = Math.min((Date.now() - start) / dur, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      const v = Math.round(target * eased)
      setPublishedVideo(prev => (prev ? { ...prev, views: v } : prev))
      if (t >= 1 && viewsTimer.current) { clearInterval(viewsTimer.current); viewsTimer.current = null }
    }, 60)
  }

  useEffect(() => () => { if (viewsTimer.current) clearInterval(viewsTimer.current) }, [])

  // ── Fetch YouTube stats on mount ─────────────────────────────────────────
  useEffect(() => {
    async function fetchYT() {
      try {
        const res = await fetch('/api/youtube')
        if (res.ok) {
          const data = await res.json() as ChannelStats
          setYtStats(data)
        }
      } catch {}
    }
    fetchYT()
    // Refresh every 5 minutes
    const interval = setInterval(fetchYT, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  // ── Wandering + talking (idle AND during the overnight cycle) ──────────────
  useEffect(() => {
    // Only freeze the office while the intern is talking to the CEO
    if (chatActive) return

    const running = cycleState === 'running'
    const IDS: EmployeeId[] = ['marcus', 'yuki', 'sofia', 'dev']

    const wander = () => {
      // During the cycle, move everyone at once so they all run around (each in its own zone)
      const movers = running ? IDS : [IDS[Math.floor(Math.random() * IDS.length)]]
      setEmployees(prev => {
        const next = { ...prev }
        for (const id of movers) {
          const zone = WANDER_ZONES[id]
          const spot = zone[Math.floor(Math.random() * zone.length)]
          next[id] = { ...prev[id], currentPosition: spot, targetPosition: spot, status: 'walking' }
        }
        return next
      })
    }

    const speakSolo = () => {
      const id = IDS[Math.floor(Math.random() * IDS.length)]
      const phrases = IDLE_PHRASES[id]
      const msg = phrases[Math.floor(Math.random() * phrases.length)]
      setEmployees(prev => ({ ...prev, [id]: { ...prev[id], message: msg } }))
      setTimeout(() => {
        setEmployees(prev => {
          const e = prev[id]
          // Clear only if it's still the same bubble (don't wipe a newer one)
          return e?.message === msg ? { ...prev, [id]: { ...e, message: null } } : prev
        })
      }, 4500)
    }

    const speakConvo = () => {
      const pair = IDLE_CONVOS[idleConvoIdx.current % IDLE_CONVOS.length]
      idleConvoIdx.current++
      // Add to conversation feed
      setConvos(prev => [...prev, {
        id: `idle-${Date.now()}`,
        time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        fromId: pair.from,
        from: EMPLOYEES[pair.from]?.name ?? pair.from,
        toId: pair.to as EmployeeId | 'all',
        to: pair.to === 'all' ? 'Everyone' : (EMPLOYEES[pair.to as EmployeeId]?.name ?? pair.to),
        message: pair.message,
      }])
      // Show bubble on sprite
      setEmployees(prev => ({
        ...prev,
        [pair.from]: { ...prev[pair.from], message: pair.message.slice(0, 60), status: 'speaking' },
      }))
      setTimeout(() => {
        setEmployees(prev => {
          const e = prev[pair.from]
          return e?.status === 'speaking' ? { ...prev, [pair.from]: { ...e, message: null, status: 'idle' } } : prev
        })
      }, 5000)
    }

    // Kick off immediately
    wander()

    // During the cycle: everyone runs around fast with frequent chatter bubbles.
    // The Team Comms feed is driven by the cycle API, so skip client convos then.
    const wanderInterval = setInterval(wander,    running ? 1700 : 3800)
    const soloInterval   = setInterval(speakSolo, running ? 3500 : 11000)
    const convoInterval  = running ? null : setInterval(speakConvo, 18000)

    return () => {
      clearInterval(wanderInterval)
      clearInterval(soloInterval)
      if (convoInterval) clearInterval(convoInterval)
    }
  }, [cycleState, chatActive])

  // ── SSE event processor ───────────────────────────────────────────────────
  const processEvent = useCallback((event: ServerEvent) => {
    switch (event.type) {
      case 'phase':
        setPhase(event.phase); break
      case 'employee_move':
        setEmployees(prev => ({
          ...prev,
          [event.id]: { ...prev[event.id], currentPosition: { x: event.x, y: event.y }, targetPosition: { x: event.x, y: event.y }, status: event.status },
        })); break
      case 'employee_speak':
        setEmployees(prev => ({ ...prev, [event.id]: { ...prev[event.id], message: event.message } }))
        setTimeout(() => {
          setEmployees(prev => {
            const e = prev[event.id]
            // Clear only if this exact bubble is still showing (agents may be wandering)
            return e?.message === event.message ? { ...prev, [event.id]: { ...e, message: null } } : prev
          })
        }, 5800)
        break
      case 'employee_status':
        setEmployees(prev => ({ ...prev, [event.id]: { ...prev[event.id], status: event.status } })); break
      case 'log':
        setLogs(prev => [...prev, { id: String(++eid.current), time: event.time, employeeId: event.employeeId, employee: event.employee, text: event.text, emoji: event.emoji, level: event.level }]); break
      case 'conversation':
        setConvos(prev => [...prev, { id: String(++cid.current), time: event.time, fromId: event.fromId, from: event.from, toId: event.toId, to: event.to, message: event.message }]); break
      case 'task':
        setTasks(prev => {
          const entry: TaskEntry = {
            id: event.id,
            employeeId: event.employeeId,
            employee: event.employee,
            task: event.task,
            status: event.status,
            actionable: event.actionable,
          }
          // Update in place if a task with this id already exists
          if (event.id) {
            const i = prev.findIndex(t => t.id === event.id)
            if (i >= 0) {
              const next = [...prev]
              next[i] = { ...next[i], ...entry }
              return next
            }
          }
          // New actionable task assigned to the player → surface it on the board
          if (event.actionable) setTaskFocus(f => ({ id: event.employeeId, key: f.key + 1 }))
          return [...prev, entry]
        }); break
      case 'output':
        setOutputs(prev => [...prev, { id: String(++oid.current), employeeId: event.employeeId, employee: event.employee, type: event.outputType, title: event.title, content: event.content, timestamp: event.timestamp, taskId: event.taskId, thumbnails: event.thumbnails }]); break
      case 'stats':
        // Cycle-end stat bumps overlay on top of real YouTube data
        if (ytStats) setYtStats(prev => prev ? { ...prev, subscribers: event.subscribers } : prev)
        break
      case 'video_candidates':
        candidatesRef.current = event.candidates
        setCandidates(event.candidates)
        break
      case 'complete':
        setCycleState('complete'); setEmployees(JSON.parse(JSON.stringify(EMPLOYEES)))
        // Surface the CEO's publish options once the overnight work is done
        if (candidatesRef.current.length > 0) setPublishOpen(true)
        break
      case 'error':
        setCycleState('idle'); break
      case 'chat_answer':
        break // handled directly in ChatInput
    }
  }, [ytStats])

  const runCycle = async () => {
    if (cycleState === 'running') return
    setLogs([]); setOutputs([]); setTasks([])
    setCandidates([]); candidatesRef.current = []; setPublishOpen(false)
    setPhase('idle')
    setEmployees(JSON.parse(JSON.stringify(EMPLOYEES))); setCycleState('running')
    // Keep convos (idle convos stay, new ones append)
    try {
      const res = await fetch('/api/cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelStats: ytStats ?? undefined }),
      })
      if (!res.body) throw new Error('no stream')
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = ''
      while (true) {
        const { done, value } = await reader.read(); if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n'); buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (line.startsWith('data: ')) { try { processEvent(JSON.parse(line.slice(6)) as ServerEvent) } catch {} }
        }
      }
    } catch { setCycleState('idle') }
    finally { setCycleState(s => s === 'running' ? 'complete' : s) }
  }

  // ── Let the AI actually do one of Dev's assigned tasks ────────────────────
  const runTask = async (task: TaskEntry) => {
    if (runningTaskId || !task.id) return
    setRunningTaskId(task.id)
    const recentOutputs = outputs
      .slice(-4)
      .map(o => `[${o.employee}] ${o.title}:\n${o.content.slice(0, 200)}`)
      .join('\n\n')
    try {
      const res = await fetch('/api/dotask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          task: task.task,
          recentOutputs: recentOutputs || undefined,
          channelStats: ytStats ?? undefined,
        }),
      })
      if (!res.body) throw new Error('no stream')
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = ''
      while (true) {
        const { done, value } = await reader.read(); if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n'); buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (line.startsWith('data: ')) { try { processEvent(JSON.parse(line.slice(6)) as ServerEvent) } catch {} }
        }
      }
    } catch {}
    finally { setRunningTaskId(null) }
  }

  // ── Let any staff member mark a task as done ──────────────────────────────
  const completeTask = (taskId: string) => {
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: 'complete' as const } : t)))
  }

  const PANEL_W = 268

  return (
    <div style={{
      height: '100dvh', display: 'flex', flexDirection: 'column',
      background: '#fff', overflow: 'hidden',
      fontFamily: 'var(--font-cartoon), "Fredoka", "Trebuchet MS", system-ui, sans-serif',
    }}>

      {/* ── HEADER ──────────────────────────────────────────────────── */}
      <div style={{
        height: 44, background: '#fff',
        display: 'flex', alignItems: 'center',
        padding: '0 22px', gap: 14, flexShrink: 0,
        borderBottom: '1px solid #ececec',
      }}>
        <span style={{ fontSize: 11, letterSpacing: '0.24em', color: '#111', fontWeight: 600 }}>STARTUPPY</span>
        <div style={{ width: 1, height: 12, background: '#e2e2e2' }} />
        <span style={{ fontSize: 11, color: '#9a9a9a', fontWeight: 400 }}>PixelPulse Studios</span>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {ytStats && (
            <span style={{ fontSize: 10, color: '#bbb', letterSpacing: '0.04em' }}>
              {ytStats.handle}
            </span>
          )}
          <BackgroundMusic />
        </div>
      </div>

      {/* ── BODY ────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, background: '#e6e6e6', gap: 8, padding: 8 }}>

        {/* ── LEFT PANEL ─────────────────────────────────────────── */}
        <div style={{
          width: PANEL_W, border: '1px solid #d0d0d0',
          flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: 0,
          background: '#fff',
        }}>
          <div style={{ flexShrink: 0, borderBottom: '1px solid #ececec' }}>
            <ChannelOverview ytStats={ytStats} cycleState={cycleState} publishedVideo={publishedVideo} />
          </div>

          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ flexShrink: 0 }}>
              <PanelHeader label="Digital Twin's Comms" />
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <AgentConvFeed messages={convos} />
            </div>
          </div>
        </div>

        {/* ── CENTER ─────────────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', border: '1px solid #d0d0d0', background: '#fff' }}>

          {/* Transport controls — top middle, above the map */}
          <div style={{
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 5,
            padding: '12px 0 11px',
            borderBottom: '1px solid #ececec',
            background: '#fff',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '2px 0',
              background: 'transparent',
            }}>
              <TransportButton kind="rewind" />
              <button
                onClick={runCycle}
                disabled={cycleState === 'running'}
                aria-label="Run overnight cycle"
                style={{
                  width: 26, height: 26, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: 'none',
                  background: cycleState === 'running' ? '#9ca3af' : '#4b5563',
                  color: '#fff',
                  cursor: cycleState === 'running' ? 'default' : 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {cycleState === 'running' ? (
                  <span style={{ display: 'flex', gap: 2 }}>
                    <span style={{ width: 2.5, height: 9, background: '#fff', borderRadius: 1 }} />
                    <span style={{ width: 2.5, height: 9, background: '#fff', borderRadius: 1 }} />
                  </span>
                ) : (
                  <span style={{
                    width: 0, height: 0,
                    borderTop: '5px solid transparent',
                    borderBottom: '5px solid transparent',
                    borderLeft: '8px solid #fff',
                    marginLeft: 2,
                  }} />
                )}
              </button>
              <TransportButton kind="forward" />
            </div>
            {cycleState !== 'idle' && (
              <span style={{ fontSize: 8.5, letterSpacing: '0.16em', color: '#aaa', textTransform: 'uppercase' }}>
                {cycleState === 'running' ? 'Running' : 'Complete'}
              </span>
            )}
            {cycleState === 'complete' && candidates.length > 0 && (
              <button
                onClick={() => setPublishOpen(true)}
                style={{
                  marginTop: 2, padding: '6px 14px', background: '#111', color: '#fff',
                  border: 'none', fontSize: 10, letterSpacing: '0.06em', cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Review &amp; publish · {candidates.length} videos
              </button>
            )}
          </div>

          {/* Office map fills the rest */}
          <div style={{ flex: 1, minHeight: 0 }}>
            <Office employees={employees} phase={phase} onEmployeeClick={setInspected} fast={cycleState === 'running'} />
          </div>
        </div>

        {/* ── RIGHT PANEL ────────────────────────────────────────── */}
        <div style={{
          width: PANEL_W, border: '1px solid #d0d0d0',
          flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: 0,
          background: '#fff',
        }}>
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderBottom: '1px solid #ececec' }}>
            <div style={{ flexShrink: 0 }}>
              <PanelHeader label="Task Board" />
            </div>
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
              <TaskBoard tasks={tasks} employees={employees} outputs={outputs} onRunTask={runTask} runningTaskId={runningTaskId} onViewOutput={setViewedOutput} onCompleteTask={completeTask} focusEmployee={taskFocus.id} focusKey={taskFocus.key} />
            </div>
          </div>

          <div style={{ flexShrink: 0 }}>
            <PanelHeader label="Chat" />
            <ChatInput outputs={outputs} channelStats={ytStats} onEvent={processEvent} onActiveChange={setChatActive} />
          </div>
        </div>
      </div>

      {inspected && (
        <InspectModal employee={inspected} outputs={outputs} onClose={() => setInspected(null)} />
      )}

      {viewedOutput && (
        <OutputViewerModal output={viewedOutput} onClose={() => setViewedOutput(null)} />
      )}

      {publishOpen && candidates.length > 0 && (
        <PublishModal
          candidates={candidates}
          onUpload={publishVideo}
          onClose={() => setPublishOpen(false)}
        />
      )}
    </div>
  )
}
