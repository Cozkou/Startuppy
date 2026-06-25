import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { COMPANY_CONTEXT, MARCUS_PERSONA, YUKI_PERSONA, SOFIA_PERSONA, DEV_PERSONA } from '@/lib/personas'
import type { EmployeeId } from '@/lib/types'

export const maxDuration = 60

const MODEL = google('gemini-2.0-flash')

const PERSONAS: Record<EmployeeId, string> = {
  marcus: MARCUS_PERSONA,
  yuki:   YUKI_PERSONA,
  sofia:  SOFIA_PERSONA,
  dev:    DEV_PERSONA,
}

export async function POST(req: Request) {
  const { employeeId, question, context } = await req.json() as {
    employeeId: EmployeeId
    question: string
    context?: string
  }

  const persona = PERSONAS[employeeId]
  if (!persona) return Response.json({ error: 'Unknown employee' }, { status: 400 })

  const recentContext = context
    ? `\n\nRECENT TEAM OUTPUTS:\n${context}`
    : ''

  const { text } = await generateText({
    model: MODEL,
    system: `${persona}\n\nCOMPANY CONTEXT:\n${COMPANY_CONTEXT}${recentContext}`,
    prompt: `A user is directly asking you a question. Stay completely in character. Be specific, be useful, be you.\n\nQuestion: ${question}`,
  })

  return Response.json({ answer: text })
}
