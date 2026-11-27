import type { Metadata } from 'next'
import { ToastProvider } from '../src/components/ToastProvider'
import '../src/index.css'

export const metadata: Metadata = {
  title: 'Nước Ngon POS',
  description: 'Ứng dụng bán hàng tại quầy',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <ToastProvider>
          <div id="root">{children}</div>
        </ToastProvider>
      </body>
    </html>
  )
}
