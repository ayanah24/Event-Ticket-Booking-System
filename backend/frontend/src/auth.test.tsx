import { afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminRoute } from './components/AdminRoute'
import { AuthProvider } from './auth/AuthContext'
import { Login } from './pages/Login'

vi.mock('./api/auth', () => ({ login: vi.fn(), me: vi.fn().mockResolvedValue({ user: { id: 'u', name: 'User', email: 'user@example.com', role: 'user' } }), register: vi.fn() }))
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear() })

describe('auth UI and route guards', () => {
  it('redirects logged out users from protected routes to login', async () => {
    render(<MemoryRouter initialEntries={['/private']}><AuthProvider><Routes>
      <Route path="/login" element={<p>Login route</p>} />
      <Route path="/private" element={<ProtectedRoute><p>Private content</p></ProtectedRoute>} />
    </Routes></AuthProvider></MemoryRouter>)
    expect(await screen.findByText('Login route')).toBeInTheDocument()
  })

  it('blocks a normal user from admin routes', async () => {
    localStorage.setItem('token', 'test-token')
    render(<MemoryRouter initialEntries={['/admin']}><AuthProvider><Routes>
      <Route path="/" element={<p>Home route</p>} />
      <Route path="/login" element={<p>Login route</p>} />
      <Route path="/admin" element={<AdminRoute><p>Admin content</p></AdminRoute>} />
    </Routes></AuthProvider></MemoryRouter>)
    expect(await screen.findByText('Home route')).toBeInTheDocument()
    expect(screen.queryByText('Admin content')).not.toBeInTheDocument()
    localStorage.clear()
  })

  it('validates login fields and signs in after successful API response', async () => {
    const authApi = await import('./api/auth')
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt', user: { id: '1', name: 'Ari', email: 'ari@example.com', role: 'user' } })
    render(<MemoryRouter><AuthProvider><Login /></AuthProvider></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ari@example.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith({ email: 'ari@example.com', password: 'password123' }))
  })

  it('redirects admins to the admin page after login', async () => {
    const authApi = await import('./api/auth')
    vi.mocked(authApi.login).mockResolvedValue({ token: 'admin-jwt', user: { id: 'a', name: 'Admin', email: 'admin@example.com', role: 'admin' } })
    const view = render(<MemoryRouter initialEntries={['/login']}><AuthProvider><Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<p>Admin destination</p>} />
    </Routes></AuthProvider></MemoryRouter>)
    fireEvent.change(view.getByLabelText(/email/i), { target: { value: 'admin@example.com' } })
    fireEvent.change(view.getByLabelText(/password/i), { target: { value: 'password123' } })
    fireEvent.click(view.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText('Admin destination')).toBeInTheDocument()
  })
})
