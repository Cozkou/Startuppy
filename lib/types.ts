export type EmployeeId = 'marcus' | 'yuki' | 'sofia' | 'dev'

export interface Position {
  x: number
  y: number
}

export type EmployeeStatus = 'idle' | 'walking' | 'working' | 'meeting' | 'speaking' | 'thinking'

export interface Employee {
  id: EmployeeId
  name: string
  role: string
  color: string
  glowColor: string
  emoji: string
  defaultPosition: Position
  currentPosition: Position
  targetPosition: Position
  status: EmployeeStatus
  message: string | null
}

export type LogLevel = 'info' | 'success' | 'working' | 'meeting'

export interface LogEntry {
  id: string
  time: string
  employeeId: EmployeeId
  employee: string
  text: string
  emoji: string
  level: LogLevel
}

export type OutputType = 'plan' | 'video_idea' | 'social_post' | 'research' | 'summary' | 'competitor_analysis' | 'script_outline' | 'thumbnail_concepts'

export interface ThumbnailConcept {
  overlayText: string   // big words on the thumbnail (max ~3 words)
  mainVisual: string    // the focal element
  mood: string          // short mood/style descriptor
  bgColor: string       // hex colour for the background
  whyItWorks: string    // one line rationale
}

export interface Output {
  id: string
  employeeId: EmployeeId
  employee: string
  type: OutputType
  title: string
  content: string
  timestamp: string
  taskId?: string
  thumbnails?: ThumbnailConcept[]
}

// A complete, ready-to-publish video package the CEO can review and upload
export interface VideoCandidate {
  id: string
  title: string
  description: string        // YouTube description
  hook: string               // first-10-seconds hook
  scriptOutline: string      // production-ready outline (multi-line)
  thumbnail: ThumbnailConcept
  projectedViews: number     // estimated views if published
}

export type TaskStatus = 'idle' | 'working' | 'complete'

export interface TaskEntry {
  id?: string
  employeeId: EmployeeId
  employee: string
  task: string
  status: TaskStatus
  actionable?: boolean // can the player run this task with AI?
}

export interface ConversationMessage {
  id: string
  time: string
  fromId: EmployeeId
  from: string
  toId: EmployeeId | 'all'
  to: string
  message: string
}

export type CyclePhase =
  | 'idle'
  | 'morning_standup'
  | 'planning'
  | 'deep_work'
  | 'review'
  | 'wrap_up'
  | 'complete'

export type ServerEvent =
  | { type: 'phase'; phase: CyclePhase; label: string; time: string }
  | { type: 'employee_move'; id: EmployeeId; x: number; y: number; status: EmployeeStatus }
  | { type: 'employee_speak'; id: EmployeeId; message: string }
  | { type: 'employee_status'; id: EmployeeId; status: EmployeeStatus }
  | { type: 'log'; time: string; employeeId: EmployeeId; employee: string; text: string; emoji: string; level: LogLevel }
  | { type: 'conversation'; fromId: EmployeeId; from: string; toId: EmployeeId | 'all'; to: string; message: string; time: string }
  | { type: 'task'; employeeId: EmployeeId; employee: string; task: string; status: TaskStatus; id?: string; actionable?: boolean }
  | { type: 'output'; employeeId: EmployeeId; employee: string; outputType: OutputType; title: string; content: string; timestamp: string; taskId?: string; thumbnails?: ThumbnailConcept[] }
  | { type: 'stats'; subscribers: number; views?: number }
  | { type: 'video_candidates'; candidates: VideoCandidate[] }
  | { type: 'complete'; summary: string }
  | { type: 'error'; message: string }
  | { type: 'chat_answer'; from: string; text: string }
