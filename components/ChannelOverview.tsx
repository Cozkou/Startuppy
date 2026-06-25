'use client'

import type { ChannelStats } from '@/app/api/youtube/route'

interface Props {
  ytStats: ChannelStats | null
  cycleState: 'idle' | 'running' | 'complete'
}

function nextMilestone(subs: number): number {
  const milestones = [1e4, 5e4, 1e5, 5e5, 1e6, 2e6, 5e6, 10e6, 20e6, 50e6, 100e6]
  return milestones.find(m => m > subs) ?? Math.ceil(subs / 1e6 + 1) * 1e6
}

function fmt(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toLocaleString()
}

export function ChannelOverview({ ytStats, cycleState }: Props) {
  const subs = ytStats?.subscribers ?? null
  const goal = subs ? nextMilestone(subs) : null
  const pct  = subs && goal ? Math.min((subs / goal) * 100, 100) : 0

  const videoState = cycleState === 'running' ? 'In progress' : cycleState === 'complete' ? 'Planned' : 'Pending'

  return (
    <div style={{ padding: '16px 18px 18px' }}>

      {/* Channel name */}
      <div style={{ fontSize: 13, fontWeight: 600, color: '#111', letterSpacing: '-0.01em' }}>
        {ytStats?.name ?? 'PixelPulse Studios'}
      </div>
      {ytStats?.handle && (
        <div style={{ fontSize: 9, color: '#aaa', letterSpacing: '0.04em', marginTop: 2, marginBottom: 16 }}>
          {ytStats.handle} · {ytStats.videos?.toLocaleString()} videos
        </div>
      )}

      {/* Stats — plain rows */}
      <div style={{ display: 'flex', gap: 18, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.12em', marginBottom: 5 }}>SUBSCRIBERS</div>
          <div style={{ fontSize: 22, fontWeight: 600, color: '#111', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', lineHeight: 1 }}>
            {subs !== null ? fmt(subs) : '—'}
          </div>
        </div>
        <div style={{ width: 1, background: '#ececec' }} />
        <div>
          <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.12em', marginBottom: 5 }}>TOTAL VIEWS</div>
          <div style={{ fontSize: 22, fontWeight: 600, color: '#111', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', lineHeight: 1 }}>
            {ytStats?.views != null ? fmt(ytStats.views) : '—'}
          </div>
        </div>
      </div>

      {/* Progress to next milestone */}
      {subs !== null && goal !== null ? (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 9, color: '#aaa', letterSpacing: '0.06em' }}>NEXT · {fmt(goal)}</span>
            <span style={{ fontSize: 9, color: '#888', fontVariantNumeric: 'tabular-nums' }}>{pct.toFixed(1)}%</span>
          </div>
          <div style={{ height: 3, background: '#eee', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${pct}%`, background: '#111', transition: 'width 1.2s ease' }} />
          </div>
        </div>
      ) : !ytStats ? (
        <div style={{ marginBottom: 16, fontSize: 9, color: '#ccc' }}>
          {process.env.NODE_ENV !== 'production' ? 'Add YOUTUBE_API_KEY to .env.local' : 'Loading…'}
        </div>
      ) : null}

      {/* Mission — plain list */}
      <div style={{ borderTop: '1px solid #ececec', paddingTop: 13 }}>
        <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.12em', marginBottom: 10 }}>THIS WEEK</div>
        <MissionRow label="Video 1" value={videoState} />
        <MissionRow label="Video 2" value="Queued" />
        <div style={{ marginTop: 10, fontSize: 9, color: '#aaa', lineHeight: 1.6 }}>
          Goal · grow 10k → 50k subscribers
        </div>
      </div>
    </div>
  )
}

function MissionRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', padding: '4px 0' }}>
      <span style={{ fontSize: 11, color: '#333' }}>{label}</span>
      <span style={{ marginLeft: 'auto', fontSize: 9, color: '#999', letterSpacing: '0.04em' }}>{value}</span>
    </div>
  )
}
