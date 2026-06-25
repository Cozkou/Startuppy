import type { Metadata } from 'next'
import { Fredoka } from 'next/font/google'
import './globals.css'

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cartoon',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Startuppy — Autonomous AI Companies',
  description: 'Watch AI employees build a real company — PixelPulse Studios, a YouTube channel growing from 10k to 50k subscribers.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={fredoka.variable}>
      <body style={{ background: '#0d1117', color: '#e2e8f0', margin: 0 }}>
        {children}
      </body>
    </html>
  )
}
