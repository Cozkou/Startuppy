import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import type { ServerEvent, EmployeeId, TaskStatus } from '@/lib/types'
import { COMPANY_CONTEXT, MARCUS_PERSONA, YUKI_PERSONA, SOFIA_PERSONA, DEV_PERSONA } from '@/lib/personas'
import type { ChannelStats } from '@/app/api/youtube/route'

export const maxDuration = 300

const MODEL = google('gemini-2.0-flash')

function encode(e: ServerEvent): string { return `data: ${JSON.stringify(e)}\n\n` }
const delay = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

let simMin = 22 * 60
const clock = () => `${String(Math.floor(simMin / 60)).padStart(2,'0')}:${String(simMin % 60).padStart(2,'0')}`
const tick  = (m: number) => { simMin += m }

export async function POST(req: Request) {
  simMin = 22 * 60 // Start at 10pm

  const body = await req.json().catch(() => ({})) as { channelStats?: ChannelStats }
  const ch = body.channelStats

  // Build real channel context string
  const channelContext = ch
    ? `LIVE CHANNEL DATA:\n- Channel: ${ch.name} (${ch.handle})\n- Subscribers: ${ch.subscribers.toLocaleString()}\n- Total Views: ${ch.views.toLocaleString()}\n- Total Videos: ${ch.videos}`
    : `CHANNEL: PixelPulse Studios — growing YouTube channel in AI/tech space`

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()
      const send = (e: ServerEvent) => { try { controller.enqueue(enc.encode(encode(e))) } catch {} }

      const convo = (fromId: EmployeeId, toId: EmployeeId | 'all', msg: string) => {
        const names: Record<string, string> = { marcus:'Marcus', yuki:'Yuki', sofia:'Sofia', dev:'Dev' }
        send({ type: 'conversation', fromId, from: names[fromId]!, toId, to: toId === 'all' ? 'Everyone' : names[toId as string]!, message: msg, time: clock() })
        send({ type: 'employee_speak', id: fromId, message: msg.slice(0,70) })
      }

      const task = (id: EmployeeId, name: string, t: string, s: TaskStatus) =>
        send({ type: 'task', employeeId: id, employee: name, task: t, status: s })

      const move = (id: EmployeeId, x: number, y: number, s: 'walking'|'working'|'idle' = 'walking') =>
        send({ type: 'employee_move', id, x, y, status: s })

      try {
        // ── PHASE 1: KICKOFF ─────────────────────────────────────────────
        send({ type: 'phase', phase: 'morning_standup', label: 'Overnight kickoff', time: clock() })

        // All agents return to desks
        move('marcus', 22, 34, 'working'); move('yuki', 22, 69, 'working')
        move('sofia', 76, 34, 'working'); move('dev', 76, 69, 'working')
        await delay(400)

        task('marcus', 'Marcus', 'Generating 3 video ideas from channel data', 'working')
        task('yuki',   'Yuki',   'Waiting for CEO topic decision',             'idle')
        task('sofia',  'Sofia',  'Preparing thumbnail concepts',               'idle')
        task('dev',    'Dev',    'Running competitor channel analysis',         'working')

        convo('marcus', 'all', 'Overnight cycle starting. Everyone on their tasks — I\'ll have ideas ready shortly.')
        await delay(600)
        convo('dev', 'marcus', 'On it. Pulling competitor data now.')

        // ── PHASE 2: DEEP WORK — parallel AI calls ────────────────────────
        send({ type: 'phase', phase: 'deep_work', label: 'Overnight — AI generating', time: clock() })
        tick(60)

        // Fire Marcus + Dev in parallel
        const [marcusResult, devResult] = await Promise.all([
          generateText({
            model: MODEL,
            system: `${MARCUS_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `It's the overnight planning session. Based on the following REAL YouTube channel data, generate the 3 best video ideas for this week.\n\n${channelContext}\n\nFor each idea:\n1. VIDEO TITLE (punchy, high CTR)\n2. WHY NOW — what's the timing/trend\n3. TARGET AUDIENCE — who specifically\n4. EXPECTED PERFORMANCE — why this will do well\n\nMark the top pick with ★. Be specific, data-driven, no fluff. These are real decisions that affect real growth.`,
          }),
          generateText({
            model: MODEL,
            system: `${DEV_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `Run a competitor analysis on 3 YouTube channels in the same AI/tech niche.\n\n${channelContext}\n\nFor each competitor:\n1. CHANNEL NAME + handle\n2. RECENT VIDEOS — what are they covering this week?\n3. PERFORMANCE SIGNALS — what's getting views?\n4. CONTENT GAP — what aren't they covering that we could own?\n\nEnd with: OPPORTUNITY SUMMARY — the single biggest gap we can exploit right now.\n\nBe specific. Cite real patterns. This goes directly to Marcus.`,
          }),
        ])
        tick(15)

        // Stream Marcus's ideas as output
        send({ type: 'output', employeeId: 'marcus', employee: 'Marcus', outputType: 'video_idea', title: 'Video Ideas — CEO Pick', content: marcusResult.text, timestamp: clock() })
        task('marcus', 'Marcus', 'Video ideas generated — top pick selected', 'complete')
        convo('marcus', 'yuki', 'Yuki — top idea locked. Starting your script now.')
        convo('marcus', 'sofia', 'Sofia — brief coming your way. Get thumbnails and titles ready.')

        // Stream Dev's analysis
        send({ type: 'output', employeeId: 'dev', employee: 'Dev', outputType: 'competitor_analysis', title: 'Competitor Analysis', content: devResult.text, timestamp: clock() })
        task('dev', 'Dev', 'Competitor analysis complete', 'complete')
        convo('dev', 'marcus', 'Competitor analysis done. There\'s a clear gap in the market — check the report.')

        // Extract top idea for Yuki + Sofia
        // Extract the starred top idea or fall back to the first paragraph
        const starIdx = marcusResult.text.indexOf('★')
        const topIdea = starIdx >= 0
          ? marcusResult.text.slice(starIdx, marcusResult.text.indexOf('\n\n', starIdx)).trim()
          : (marcusResult.text.split('\n\n')[0] ?? 'AI tools comparison video for developers')

        task('yuki',  'Yuki',  'Writing full script outline', 'working')
        task('sofia', 'Sofia', 'Generating thumbnail concepts + title options', 'working')

        // ── PHASE 3: YUKI + SOFIA in parallel ────────────────────────────
        tick(30)
        const [yukiResult, sofiaResult] = await Promise.all([
          generateText({
            model: MODEL,
            system: `${YUKI_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `Marcus just approved the top video idea. Generate a full, production-ready script outline.\n\nVIDEO CONCEPT:\n${topIdea}\n\n${channelContext}\n\nFollow your standard format exactly:\n\n**HOOK (first 10 seconds)**\n[Exact words or approach — make it impossible to click away]\n\n**PROBLEM STATEMENT**\n[Why the viewer should care — be specific]\n\n**SECTION 1: [Title]**\n[What it covers]\n\n**SECTION 2: [Title]**\n[What it covers]\n\n**SECTION 3: [Title]**\n[What it covers]\n\n**CALL TO ACTION**\n[Specific, not generic]\n\n**ESTIMATED DURATION:** [X minutes]\n\n**PRODUCTION NOTES:**\n[B-roll needed, specific shots, post-production requirements]\n\nMake this feel premium. Every section serves retention.`,
          }),
          generateText({
            model: MODEL,
            system: `${SOFIA_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `Marcus approved the video idea. Create all marketing assets.\n\nVIDEO CONCEPT:\n${topIdea}\n\n${channelContext}\n\n## TITLE OPTIONS (exactly 5)\nFor each: CTR score /10 + one-line reasoning. Mark your recommended pick with ★.\n\n## THUMBNAIL CONCEPTS (exactly 4)\nFor each:\n- Background mood + colour\n- Text overlay (max 3 words)\n- Main visual element\n- Why it will stop the scroll\n\n## POSTING STRATEGY\n- Optimal day + time\n- A/B test recommendation\n- One thing to watch before publishing\n\nBe specific. Be bold. Make them stop scrolling.`,
          }),
        ])
        tick(20)

        // Stream Yuki's script
        send({ type: 'output', employeeId: 'yuki', employee: 'Yuki', outputType: 'script_outline', title: 'Script Outline — Video 1', content: yukiResult.text, timestamp: clock() })
        task('yuki', 'Yuki', 'Script outline complete — ready for production', 'complete')
        convo('yuki', 'marcus', 'Script outline done. Hook is strong. 12-minute runtime. Starting production pass now.')

        // Stream Sofia's thumbnails + titles
        send({ type: 'output', employeeId: 'sofia', employee: 'Sofia', outputType: 'thumbnail_concepts', title: 'Thumbnails + Titles — Video 1', content: sofiaResult.text, timestamp: clock() })
        task('sofia', 'Sofia', 'Thumbnails and titles delivered to CEO', 'complete')
        convo('sofia', 'marcus', 'Five title options and four thumbnail concepts ready. My pick is labelled ★ — it\'s going to print.')

        // ── PHASE 4: WRAP UP ─────────────────────────────────────────────
        send({ type: 'phase', phase: 'wrap_up', label: 'Overnight complete', time: clock() })
        tick(10)

        convo('marcus', 'all', 'Overnight cycle complete. Four outputs generated. Video 1 is greenlit — team resumes at 9am.')

        send({ type: 'employee_status', id: 'marcus', status: 'idle' })
        send({ type: 'employee_status', id: 'yuki',   status: 'idle' })
        send({ type: 'employee_status', id: 'sofia',  status: 'idle' })
        send({ type: 'employee_status', id: 'dev',    status: 'idle' })

        if (ch) {
          send({ type: 'stats', subscribers: ch.subscribers })
        }

        send({ type: 'phase', phase: 'complete', label: 'Complete', time: clock() })
        send({ type: 'complete', summary: `Overnight cycle complete at ${clock()}. 4 outputs: video ideas, competitor analysis, script outline, thumbnails + titles.` })

      } catch (err) {
        send({ type: 'error', message: err instanceof Error ? err.message : 'Unknown error' })
      } finally {
        try { controller.close() } catch {}
      }
    }
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  })
}
