import type { Employee, EmployeeId } from './types'

// Professional muted palette — used consistently across all UI components
export const AGENT_COLORS: Record<EmployeeId, string> = {
  marcus: '#2563eb', // blue
  yuki:   '#d97706', // amber
  sofia:  '#e11d48', // rose
  dev:    '#0284c7', // sky
}

// Positions are % of the rendered map image (0-100)
// Calibrated to the office-map.png desk layout:
//   top-left desk = Marcus (CEO), top-right = Sofia (Marketing)
//   bottom-left = Yuki (Editor),  bottom-right = Dev (Intern)
//   center round table = meeting area

export const EMPLOYEES: Record<string, Employee> = {
  marcus: {
    id: 'marcus',
    name: 'Marcus',
    role: 'CEO',
    color: AGENT_COLORS.marcus,
    glowColor: 'rgba(37,99,235,0.35)',
    emoji: '👔',
    defaultPosition: { x: 22, y: 34 },
    currentPosition: { x: 22, y: 34 },
    targetPosition: { x: 22, y: 34 },
    status: 'idle',
    message: null,
  },
  yuki: {
    id: 'yuki',
    name: 'Yuki',
    role: 'Editor/Producer',
    color: AGENT_COLORS.yuki,
    glowColor: 'rgba(217,119,6,0.35)',
    emoji: '🎬',
    defaultPosition: { x: 22, y: 69 },
    currentPosition: { x: 22, y: 69 },
    targetPosition: { x: 22, y: 69 },
    status: 'idle',
    message: null,
  },
  sofia: {
    id: 'sofia',
    name: 'Sofia',
    role: 'Marketing',
    color: AGENT_COLORS.sofia,
    glowColor: 'rgba(225,29,72,0.35)',
    emoji: '📣',
    defaultPosition: { x: 76, y: 34 },
    currentPosition: { x: 76, y: 34 },
    targetPosition: { x: 76, y: 34 },
    status: 'idle',
    message: null,
  },
  dev: {
    id: 'dev',
    name: 'Dev',
    role: 'Intern',
    color: AGENT_COLORS.dev,
    glowColor: 'rgba(2,132,199,0.35)',
    emoji: '💻',
    defaultPosition: { x: 76, y: 69 },
    currentPosition: { x: 76, y: 69 },
    targetPosition: { x: 76, y: 69 },
    status: 'idle',
    message: null,
  },
}

// Where each employee sits during a meeting (around the round table)
export const MEETING_POSITIONS: Record<string, { x: number; y: number }> = {
  marcus: { x: 46, y: 43 },
  yuki:   { x: 41, y: 52 },
  sofia:  { x: 55, y: 52 },
  dev:    { x: 48, y: 59 },
}

// Home desk positions (same as defaultPosition for easy reset)
export const DESK_POSITIONS: Record<string, { x: number; y: number }> = {
  marcus: { x: 22, y: 34 },
  yuki:   { x: 22, y: 69 },
  sofia:  { x: 76, y: 34 },
  dev:    { x: 76, y: 69 },
}

// Sprite sheet: 1024x576 with 4 frames (front, back, right, left)
// Each frame = 256x576 natural px
export const SPRITE_FRAMES = {
  front: 0,
  back:  1,
  right: 2,
  left:  3,
} as const
