import type { Metadata } from 'next'
import './globals.css'
import { AppProvider } from '@/lib/store'

export const metadata: Metadata = {
  title: 'POS System',
  description: '飲食店向けPOSシステム',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="font-sans bg-gray-100 text-gray-900 antialiased">
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  )
}
