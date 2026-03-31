import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Cultural Insight Engine',
  description: 'Weekly cultural insights from newsletters',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
