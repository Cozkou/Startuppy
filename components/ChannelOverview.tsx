'use client'

import type { ChannelStats } from '@/app/api/youtube/route'

interface Props {
  ytStats: ChannelStats | null
  cycleState: 'idle' | 'running' | 'complete'
  publishedVideo?: { title: string; views: number } | null
}

const VIEW_GOAL = 2_000_000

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

export function ChannelOverview({ ytStats, cycleState, publishedVideo }: Props) {
  const subs = ytStats?.subscribers ?? null
  const goal = subs ? nextMilestone(subs) : null
  const pct  = subs && goal ? Math.min((subs / goal) * 100, 100) : 0

  const viewPct = publishedVideo ? Math.min((publishedVideo.views / VIEW_GOAL) * 100, 100) : 0
  const goalHit = publishedVideo ? publishedVideo.views >= VIEW_GOAL : false

  const videoState = publishedVideo
    ? 'Published'
    : cycleState === 'running' ? 'In progress' : cycleState === 'complete' ? 'Ready to publish' : 'Pending'

  return (
    <div style={{ padding: '16px 18px 18px' }}>

      {/* Channel name */}
      <div style={{ fontSize: 9, letterSpacing: '0.12em', color: '#bbb', marginBottom: 4 }}>CHANNEL</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: '#111', letterSpacing: '-0.01em' }}>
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

      {/* Published video — progress toward the 2M-view goal */}
      {publishedVideo && (
        <div style={{ borderTop: '1px solid #ececec', paddingTop: 13, marginBottom: 16 }}>
          <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.12em', marginBottom: 8 }}>LATEST VIDEO</div>
          <div style={{ fontSize: 11, color: '#111', fontWeight: 600, lineHeight: 1.35, marginBottom: 10 }}>
            {publishedVideo.title}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 8 }}>
            <span style={{ fontSize: 22, fontWeight: 600, color: '#111', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', lineHeight: 1 }}>
              {publishedVideo.views.toLocaleString()}
            </span>
            <span style={{ fontSize: 9, color: '#aaa', letterSpacing: '0.06em' }}>views</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 9, color: '#aaa', letterSpacing: '0.06em' }}>GOAL · {fmt(VIEW_GOAL)}</span>
            <span style={{ fontSize: 9, color: goalHit ? '#111' : '#888', fontVariantNumeric: 'tabular-nums', fontWeight: goalHit ? 600 : 400 }}>
              {goalHit ? 'REACHED' : `${viewPct.toFixed(1)}%`}
            </span>
          </div>
          <div style={{ height: 3, background: '#eee', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${viewPct}%`, background: '#111', transition: 'width 0.6s ease' }} />
          </div>
        </div>
      )}

      {/* Mission — plain list */}
      <div style={{ borderTop: '1px solid #ececec', paddingTop: 13 }}>
        <div style={{ fontSize: 8, color: '#bbb', letterSpacing: '0.12em', marginBottom: 10 }}>THIS WEEK</div>
        <MissionRow label="The video" value={videoState} />
        <div style={{ marginTop: 10, fontSize: 9, color: '#aaa', lineHeight: 1.6 }}>
          Goal · drive 1 video to {fmt(VIEW_GOAL)} views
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
