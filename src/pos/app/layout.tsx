import type { Metadata } from 'next'
import '../src/index.css'

export const metadata: Metadata = {
  title: 'Nước Ngon POS',
  description: 'Ứng dụng bán hàng tại quầy',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <div id="root">{children}</div>
      </body>
    </html>
  )
}
