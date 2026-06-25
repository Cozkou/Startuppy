import { generateText, generateObject } from 'ai'
import { google } from '@ai-sdk/google'
import { z } from 'zod'
import type { ServerEvent, EmployeeId, TaskStatus, ThumbnailConcept } from '@/lib/types'
import { COMPANY_CONTEXT, MARCUS_PERSONA, YUKI_PERSONA, SOFIA_PERSONA, DEV_PERSONA } from '@/lib/personas'
import type { ChannelStats } from '@/app/api/youtube/route'

export const maxDuration = 300

const MODEL = google('gemini-2.5-flash')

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

      const task = (id: EmployeeId, name: string, t: string, s: TaskStatus, taskId?: string, actionable?: boolean) =>
        send({ type: 'task', employeeId: id, employee: name, task: t, status: s, id: taskId, actionable })

      try {
        // ── PHASE 1: KICKOFF ─────────────────────────────────────────────
        // No desk choreography — the agents freely run around the office (client-side)
        // while the real API calls generate content in the background.
        send({ type: 'phase', phase: 'morning_standup', label: 'Overnight kickoff', time: clock() })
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

        // Stream Marcus's ideas as output (linked to a completed task → View result)
        send({ type: 'output', employeeId: 'marcus', employee: 'Marcus', outputType: 'video_idea', title: 'Video Ideas — CEO Pick', content: marcusResult.text, timestamp: clock(), taskId: 'cyc-marcus-ideas' })
        task('marcus', 'Marcus', 'Video ideas generated — top pick selected', 'complete', 'cyc-marcus-ideas')
        convo('marcus', 'yuki', 'Yuki — top idea locked. Starting your script now.')
        convo('marcus', 'sofia', 'Sofia — brief coming your way. Get thumbnails and titles ready.')

        // Stream Dev's analysis
        send({ type: 'output', employeeId: 'dev', employee: 'Dev', outputType: 'competitor_analysis', title: 'Competitor Analysis', content: devResult.text, timestamp: clock(), taskId: 'cyc-dev-analysis' })
        task('dev', 'Dev', 'Competitor analysis complete', 'complete', 'cyc-dev-analysis')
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
        const [yukiResult, sofiaObj] = await Promise.all([
          generateText({
            model: MODEL,
            system: `${YUKI_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `Marcus just approved the top video idea. Generate a full, production-ready script outline.\n\nVIDEO CONCEPT:\n${topIdea}\n\n${channelContext}\n\nFollow your standard format exactly:\n\n**HOOK (first 10 seconds)**\n[Exact words or approach — make it impossible to click away]\n\n**PROBLEM STATEMENT**\n[Why the viewer should care — be specific]\n\n**SECTION 1: [Title]**\n[What it covers]\n\n**SECTION 2: [Title]**\n[What it covers]\n\n**SECTION 3: [Title]**\n[What it covers]\n\n**CALL TO ACTION**\n[Specific, not generic]\n\n**ESTIMATED DURATION:** [X minutes]\n\n**PRODUCTION NOTES:**\n[B-roll needed, specific shots, post-production requirements]\n\nMake this feel premium. Every section serves retention.`,
          }),
          generateObject({
            model: MODEL,
            schema: z.object({
              titles: z.array(z.object({
                text: z.string().describe('the title text, punchy, high CTR'),
                score: z.number().describe('CTR score out of 10'),
                reason: z.string().describe('one-line reasoning'),
                recommended: z.boolean().describe('true for the single best pick'),
              })).describe('exactly 5 title options'),
              thumbnails: z.array(z.object({
                overlayText: z.string().describe('the big text on the thumbnail, max 3 words, ALL CAPS punchy'),
                mainVisual: z.string().describe('the focal visual element'),
                mood: z.string().describe('short mood/style descriptor, e.g. "high-contrast, energetic"'),
                bgColor: z.string().describe('a hex colour like #1e293b that matches the mood and reads well behind white text'),
                whyItWorks: z.string().describe('one line: why it stops the scroll'),
              })).describe('exactly 4 distinct thumbnail concepts'),
              postingStrategy: z.string().describe('optimal day + time, an A/B test recommendation, and one thing to watch before publishing'),
            }),
            system: `${SOFIA_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `Marcus approved the video idea. Create all marketing assets for it.\n\nVIDEO CONCEPT:\n${topIdea}\n\n${channelContext}\n\nProduce exactly 5 title options and exactly 4 bold, distinct thumbnail concepts with real hex background colours. Be specific and make them stop scrolling.`,
          }),
        ])
        tick(20)

        // Stream Yuki's script
        send({ type: 'output', employeeId: 'yuki', employee: 'Yuki', outputType: 'script_outline', title: 'Script Outline — Video 1', content: yukiResult.text, timestamp: clock(), taskId: 'cyc-yuki-script' })
        task('yuki', 'Yuki', 'Script outline complete — ready for production', 'complete', 'cyc-yuki-script')
        convo('yuki', 'marcus', 'Script outline done. Hook is strong. 12-minute runtime. Starting production pass now.')

        // Build readable content from Sofia's structured assets
        const thumbnails: ThumbnailConcept[] = sofiaObj.object.thumbnails
        const sofiaContent = [
          '## TITLE OPTIONS',
          ...sofiaObj.object.titles.map((t, i) => `${i + 1}. ${t.text}  (CTR ${t.score}/10)${t.recommended ? '  ★' : ''}\n   ${t.reason}`),
          '',
          '## THUMBNAIL CONCEPTS',
          ...thumbnails.map((t, i) => `${i + 1}. "${t.overlayText}" — ${t.mainVisual}\n   Mood: ${t.mood} · ${t.bgColor}\n   Why: ${t.whyItWorks}`),
          '',
          '## POSTING STRATEGY',
          sofiaObj.object.postingStrategy,
        ].join('\n')

        // Stream Sofia's thumbnails + titles (with renderable thumbnail data)
        send({ type: 'output', employeeId: 'sofia', employee: 'Sofia', outputType: 'thumbnail_concepts', title: 'Thumbnails + Titles — Video 1', content: sofiaContent, timestamp: clock(), taskId: 'cyc-sofia-thumbs', thumbnails })
        task('sofia', 'Sofia', 'Thumbnails and titles delivered to CEO', 'complete', 'cyc-sofia-thumbs')
        convo('sofia', 'marcus', 'Five title options and four thumbnail concepts ready. My pick is labelled ★ — it\'s going to print.')

        // ── PHASE 4: WRAP UP ─────────────────────────────────────────────
        send({ type: 'phase', phase: 'wrap_up', label: 'Packaging videos', time: clock() })
        tick(10)

        convo('marcus', 'all', 'Overnight work is done. Packaging the options so I can pick what we publish.')

        // Package tonight's work into complete, ready-to-publish video options for the CEO
        try {
          const pkg = await generateObject({
            model: MODEL,
            schema: z.object({
              candidates: z.array(z.object({
                title: z.string().describe('final YouTube title, punchy, high-CTR'),
                description: z.string().describe('full YouTube description: 2-3 short paragraphs plus a few hashtags. Plain text, no markdown.'),
                hook: z.string().describe('the spoken first-10-seconds hook, 1-2 sentences'),
                scriptOutline: z.string().describe('production-ready outline: Hook, Problem, 3 content sections, Call to action, estimated duration. Use plain line breaks between sections.'),
                thumbnail: z.object({
                  overlayText: z.string().describe('big thumbnail text, max 3 words, ALL CAPS'),
                  mainVisual: z.string().describe('the focal visual element'),
                  mood: z.string().describe('short mood/style descriptor'),
                  bgColor: z.string().describe('hex colour like #1e293b that reads well behind white text'),
                  whyItWorks: z.string().describe('one line: why it stops the scroll'),
                }),
                projectedViews: z.number().describe('realistic projected views if published, an integer between 900000 and 3000000'),
              })).describe('exactly 3 distinct, fully-formed video options ready to publish'),
            }),
            system: `${MARCUS_PERSONA}\n\n${COMPANY_CONTEXT}`,
            prompt: `Overnight work is done. Package the team's output into 3 complete, ready-to-publish video options for you (the CEO) to choose between. Each option must be fully formed: final title, full YouTube description, spoken hook, production-ready script outline, and a thumbnail concept with a real hex colour. Optimise everything for the single goal: 2,000,000 views.\n\nTONIGHT'S RAW MATERIAL:\n\nVIDEO IDEAS:\n${marcusResult.text.slice(0, 900)}\n\nSCRIPT OUTLINE (top idea):\n${yukiResult.text.slice(0, 900)}\n\nTITLES + THUMBNAILS:\n${sofiaContent.slice(0, 700)}\n\nCOMPETITOR GAP:\n${devResult.text.slice(0, 500)}\n\nProduce 3 distinct, complete options.`,
          })
          const candidates = pkg.object.candidates.slice(0, 3).map((c, i) => ({ id: `vid-${i + 1}`, ...c }))
          send({ type: 'video_candidates', candidates })
          tick(5)
        } catch {
          // If packaging fails, the cycle still completes — just no publish options
        }

        convo('marcus', 'all', 'Options are ready to review. Assigning tomorrow\'s tasks now.')

        // Marcus assigns each person a concrete next task based on tonight's work
        try {
          const next = await generateObject({
            model: MODEL,
            schema: z.object({
              marcus: z.string().describe('the CEO\'s own single most important next action'),
              yuki:   z.string().describe('the editor\'s next production task for Video 1'),
              sofia:  z.string().describe('the marketer\'s next launch/distribution task'),
              dev:    z.string().describe('the intern\'s next research/support task'),
            }),
            system: `${COMPANY_CONTEXT}\n\nYou are Marcus, the CEO, planning tomorrow morning. Goal: ship Video 1 this week and grow 10k -> 50k. Based on tonight's outputs, assign ONE concrete, scoped, high-leverage next task to each team member that moves Video 1 toward publish and drives subscriber growth. Every task must have a specific deliverable and a number where possible. NEVER vague busywork like "do research" or "help out".`,
            prompt: `Tonight's outputs:\n\nVIDEO IDEAS (Marcus):\n${marcusResult.text.slice(0, 700)}\n\nCOMPETITOR ANALYSIS (Dev):\n${devResult.text.slice(0, 500)}\n\nSCRIPT OUTLINE (Yuki):\n${yukiResult.text.slice(0, 700)}\n\nMARKETING (Sofia):\n${sofiaContent.slice(0, 500)}\n\nGreenlit concept: ${topIdea}\n\nAssign tomorrow's single best next task for each of Marcus, Yuki, Sofia and Dev.`,
          })
          tick(5)
          // Dev's is player-actionable; all are mark-as-done-able
          task('marcus', 'Marcus', next.object.marcus, 'idle', 'next-marcus')
          task('yuki',   'Yuki',   next.object.yuki,   'idle', 'next-yuki')
          task('sofia',  'Sofia',  next.object.sofia,  'idle', 'next-sofia')
          task('dev',    'Dev',    next.object.dev,    'idle', 'next-dev', true)
          convo('marcus', 'all', 'Tomorrow\'s tasks are on the board. Let\'s ship Video 1.')
        } catch {
          // If task planning fails, the cycle still completes cleanly
        }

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
