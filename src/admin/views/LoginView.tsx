import { useState } from 'react'
import type { FormEvent } from 'react'
import { auth, setAdminToken } from '../lib/api'

interface Props {
  onSuccess: () => void
}

export default function LoginView({ onSuccess }: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!username.trim()) {
      setError('Vui lòng nhập tên đăng nhập.')
      return
    }

    if (!password) {
      setError('Vui lòng nhập mật khẩu.')
      return
    }

    setLoading(true)
    try {
      const response = await auth.login(username.trim(), password)
      setAdminToken(response.token)
      onSuccess()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Đăng nhập thất bại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      boxSizing: 'border-box',
      background: 'linear-gradient(145deg, #0f172a 0%, #0f3d3a 100%)',
      fontFamily: "'Inter', sans-serif",
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: 'min(390px, 100%)',
          padding: 32,
          boxSizing: 'border-box',
          borderRadius: 18,
          background: '#ffffff',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.28)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0ea5a0',
            color: '#ffffff',
            fontSize: 24,
            fontWeight: 800,
          }}>N</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, color: '#0f172a' }}>Nước Ngon Admin</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>Trang quản trị</p>
          </div>
        </div>

        <h2 style={{ margin: '0 0 20px', fontSize: 24, color: '#0f172a' }}>Đăng nhập</h2>

        <label style={{ display: 'block', marginBottom: 16 }}>
          <span style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 700, color: '#334155' }}>
            Tên đăng nhập
          </span>
          <input
            type="text"
            value={username}
            onChange={event => setUsername(event.target.value)}
            placeholder="Nhập tên đăng nhập"
            autoComplete="username"
            style={{
              width: '100%',
              height: 46,
              boxSizing: 'border-box',
              border: '1px solid #cbd5e1',
              borderRadius: 9,
              padding: '0 14px',
              fontSize: 15,
              outline: 'none',
            }}
          />
        </label>

        <label style={{ display: 'block', marginBottom: 12 }}>
          <span style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 700, color: '#334155' }}>
            Mã PIN
          </span>
          <input
            type="password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Nhập mật khẩu"
            autoComplete="current-password"
            style={{
              width: '100%',
              height: 46,
              boxSizing: 'border-box',
              border: '1px solid #cbd5e1',
              borderRadius: 9,
              padding: '0 14px',
              fontSize: 15,
              outline: 'none',
            }}
          />
        </label>

        {error && (
          <p role="alert" style={{ margin: '6px 0 14px', color: '#dc2626', fontSize: 13, fontWeight: 600 }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            height: 48,
            border: 'none',
            borderRadius: 9,
            background: '#0ea5a0',
            color: '#ffffff',
            fontSize: 15,
            fontWeight: 800,
            cursor: loading ? 'wait' : 'pointer',
            opacity: loading ? 0.7 : 1,
            marginTop: 8,
          }}
        >
          {loading ? 'Đang xác thực...' : 'Đăng nhập'}
        </button>

        <p style={{ margin: '18px 0 0', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
          Sử dụng tài khoản Admin hoặc Quản lý chi nhánh.
        </p>
      </form>
    </div>
  )
}
