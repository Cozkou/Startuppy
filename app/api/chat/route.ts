import { generateObject } from 'ai'
import { google } from '@ai-sdk/google'
import { z } from 'zod'
import type { ServerEvent, EmployeeId } from '@/lib/types'
import { COMPANY_CONTEXT, MARCUS_PERSONA } from '@/lib/personas'
import type { ChannelStats } from '@/app/api/youtube/route'

export const maxDuration = 60

const MODEL = google('gemini-2.0-flash')

function encode(e: ServerEvent): string { return `data: ${JSON.stringify(e)}\n\n` }
const delay = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

// Desk positions
const DESKS: Record<EmployeeId, { x: number; y: number }> = {
  marcus: { x: 22, y: 34 },
  yuki:   { x: 22, y: 69 },
  sofia:  { x: 76, y: 34 },
  dev:    { x: 76, y: 69 },
}

export async function POST(req: Request) {
  const { question, recentOutputs, channelStats } = await req.json() as {
    question: string
    recentOutputs?: string
    channelStats?: ChannelStats
  }

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()
      const send = (e: ServerEvent) => { try { controller.enqueue(enc.encode(encode(e))) } catch {} }

      try {
        const t = now()

        // 0. CEO stops whatever he was doing and holds at his desk for the meeting
        send({ type: 'employee_move', id: 'marcus', ...DESKS.marcus, status: 'idle' })
        await delay(250)

        // 1. Dev stands up and walks toward Marcus
        send({ type: 'employee_status', id: 'dev', status: 'walking' })
        send({ type: 'employee_move', id: 'dev', x: 30, y: 42, status: 'walking' })
        await delay(700)
        send({ type: 'employee_move', id: 'dev', x: 24, y: 38, status: 'walking' })
        await delay(700)

        // 2. Dev arrives at Marcus, both are now in a meeting; Dev asks
        send({ type: 'employee_status', id: 'marcus', status: 'meeting' })
        send({ type: 'employee_speak', id: 'dev', message: question.slice(0, 65) })
        send({ type: 'conversation', fromId: 'dev', from: 'Dev', toId: 'marcus', to: 'Marcus', message: question, time: t })

        // 3. Marcus looks up and thinks (he stays put — no wandering)
        send({ type: 'employee_status', id: 'marcus', status: 'thinking' })
        await delay(400)

        // 4. Generate Marcus's response + a concrete task for Dev
        const channelData = channelStats
          ? `LIVE CHANNEL DATA (reference benchmark for your decision):\n- Benchmark channel: ${channelStats.name} (${channelStats.handle})\n- Subscribers: ${channelStats.subscribers.toLocaleString()}\n- Total views: ${channelStats.views.toLocaleString()}\n- Videos published: ${channelStats.videos}`
          : ''
        const outputsContext = recentOutputs
          ? `\n\nRECENT TEAM OUTPUTS (build on these, don't repeat them):\n${recentOutputs}`
          : ''

        const { object } = await generateObject({
          model: MODEL,
          schema: z.object({
            answer: z.string().describe(
              'Marcus\'s spoken reply to Dev, 2-4 sentences. He briefly explains his REASONING as a CEO — what the priority is right now and WHY, tied to the 10k->50k goal and the 2-videos-this-week deadline — then hands off the task. Decisive, in-character, no fluff.'
            ),
            taskForDev: z.string().describe(
              'The single most high-leverage task for Dev right now. MUST be concrete and scoped with a clear deliverable and a number. Good example: "Find 3 untapped video opportunities in the AI productivity niche with high search interest but low competition, and summarise why each fits our audience." BAD examples (never produce these): "do some research", "look into trends", "help the team". Always specify the exact thing to find or produce, how many, the niche/angle, and the deliverable format.'
            ),
            why: z.string().describe(
              'One sentence: why THIS task is the highest-priority use of Dev\'s time right now, in terms of subscriber growth or execution speed.'
            ),
            successCriteria: z.string().describe(
              'One short sentence describing what "done well" looks like for this task — the bar Dev needs to hit.'
            ),
          }),
          system: `${MARCUS_PERSONA}\n\n${COMPANY_CONTEXT}\n\n${channelData}${outputsContext}\n\n---\nHOW YOU ASSIGN WORK:\nYou are a real decision-maker optimising for two things: subscriber growth (10k->50k) and execution speed (2 videos this week). You NEVER give vague busywork. Every task you assign to the intern is a specific, scoped, high-leverage research or analysis task with a concrete deliverable and a number attached. You think in terms of constraints, priorities, and trade-offs — you pick the ONE thing that moves the needle most right now and explain the trade-off briefly. Tasks must directly feed a video decision within days, not generic "research".`,
          prompt: `Dev (the intern) just walked over to your desk and asked:\n\n"${question}"\n\nAs Marcus, decide the single highest-leverage thing Dev should work on right now given the goal, the deadline, and what the team has already produced. Give him a sharp, specific assignment — not vague research. Explain your reasoning briefly, then hand off the task with a clear deliverable and success bar.`,
        })

        // Combined rich answer for the chat panel
        const fullAnswer = `${object.answer}\n\n► Your task: ${object.taskForDev}\n► Why it matters: ${object.why}\n► Done well = ${object.successCriteria}`

        // 5. Marcus speaks his answer (short bubble on the map)
        const answerBubble = object.answer.slice(0, 70)
        send({ type: 'employee_speak', id: 'marcus', message: answerBubble })
        send({ type: 'conversation', fromId: 'marcus', from: 'Marcus', toId: 'dev', to: 'Dev', message: object.answer, time: now() })
        send({ type: 'employee_status', id: 'marcus', status: 'idle' })

        // 6. New task for Dev on the board — lands as a queued to-do (not started yet)
        const assignedTaskId = `dev-task-${Date.now()}`
        send({ type: 'task', employeeId: 'dev', employee: 'Dev', task: object.taskForDev, status: 'idle', id: assignedTaskId, actionable: true })

        // 7. Send the full answer back to the chat input to display
        send({ type: 'chat_answer', from: 'Marcus', text: fullAnswer })

        await delay(600)

        // 8. Dev acknowledges and walks back to desk
        const ack = 'Got it. On it now.'
        send({ type: 'employee_speak', id: 'dev', message: ack })
        send({ type: 'conversation', fromId: 'dev', from: 'Dev', toId: 'marcus', to: 'Marcus', message: ack, time: now() })

        await delay(500)
        send({ type: 'employee_move', id: 'dev', x: 50, y: 55, status: 'walking' })
        await delay(600)
        send({ type: 'employee_move', id: 'dev', ...DESKS.dev, status: 'walking' })
        await delay(600)
        // Dev is back at his desk, waiting to start the assigned to-do
        send({ type: 'employee_status', id: 'dev', status: 'idle' })
        send({ type: 'task', employeeId: 'dev', employee: 'Dev', task: object.taskForDev, status: 'idle', id: assignedTaskId, actionable: true })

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
