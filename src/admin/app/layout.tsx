import type { Metadata } from 'next'
import '../index.css'

export const metadata: Metadata = {
  title: 'Nước Ngon Admin',
  description: 'Hệ thống quản lý chuỗi cửa hàng',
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
