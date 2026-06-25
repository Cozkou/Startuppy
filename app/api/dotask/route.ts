import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import type { ServerEvent } from '@/lib/types'
import { COMPANY_CONTEXT, DEV_PERSONA } from '@/lib/personas'
import type { ChannelStats } from '@/app/api/youtube/route'

export const maxDuration = 120

const MODEL = google('gemini-2.5-flash')

function encode(e: ServerEvent): string { return `data: ${JSON.stringify(e)}\n\n` }
const delay = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

const DEV_DESK = { x: 76, y: 69 }

export async function POST(req: Request) {
  const { taskId, task, recentOutputs, channelStats } = await req.json() as {
    taskId: string
    task: string
    recentOutputs?: string
    channelStats?: ChannelStats
  }

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()
      const send = (e: ServerEvent) => { try { controller.enqueue(enc.encode(encode(e))) } catch {} }

      try {
        // 1. Dev heads to his desk and gets to work
        send({ type: 'employee_move', id: 'dev', x: DEV_DESK.x, y: DEV_DESK.y, status: 'walking' })
        await delay(600)
        send({ type: 'employee_status', id: 'dev', status: 'working' })
        send({ type: 'employee_speak', id: 'dev', message: 'On it — digging into this now.' })
        send({ type: 'task', employeeId: 'dev', employee: 'Dev', task, status: 'working', id: taskId, actionable: false })
        send({ type: 'conversation', fromId: 'dev', from: 'Dev', toId: 'marcus', to: 'Marcus', message: 'Starting on it now — I\'ll have something concrete shortly.', time: now() })

        // 2. Build context
        const channelData = channelStats
          ? `LIVE CHANNEL DATA (benchmark):\n- ${channelStats.name} (${channelStats.handle})\n- ${channelStats.subscribers.toLocaleString()} subscribers · ${channelStats.views.toLocaleString()} views · ${channelStats.videos} videos`
          : ''
        const outputsContext = recentOutputs
          ? `\n\nRECENT TEAM OUTPUTS (don't repeat, build on these):\n${recentOutputs}`
          : ''

        // 3. Dev actually does the work
        const { text } = await generateText({
          model: MODEL,
          system: `${DEV_PERSONA}\n\n${COMPANY_CONTEXT}\n\n${channelData}${outputsContext}\n\n---\nYou are completing a task assigned to you by Marcus (the CEO). Deliver a thorough, structured, genuinely useful result — the kind of work that earns you a full-time offer. Be specific, cite realistic data sources, and make every point actionable.`,
          prompt: `Complete this exact task and produce the full deliverable:\n\n"${task}"\n\nFormat your response as:\n- A one-sentence summary of what you found\n- The structured findings (numbered, specific, with reasoning and any realistic data points / sources)\n- A clear recommendation at the end addressed to the team\n\nDo the actual work — don't describe how you would do it.`,
        })

        // 4. Publish the deliverable as a real output
        send({ type: 'output', employeeId: 'dev', employee: 'Dev', outputType: 'research', title: task.length > 60 ? task.slice(0, 57) + '…' : task, content: text, timestamp: now(), taskId })

        // 5. Dev reports back + task marked complete
        send({ type: 'employee_speak', id: 'dev', message: 'Done — sending the findings over to you now.' })
        const summaryLine = text.split('\n').find(l => l.trim().length > 20)?.trim().slice(0, 70) ?? 'Task complete — full write-up is in the files.'
        send({ type: 'conversation', fromId: 'dev', from: 'Dev', toId: 'marcus', to: 'Marcus', message: summaryLine, time: now() })
        send({ type: 'task', employeeId: 'dev', employee: 'Dev', task, status: 'complete', id: taskId, actionable: false })
        send({ type: 'employee_status', id: 'dev', status: 'idle' })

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
