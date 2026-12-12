import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminRoute } from './components/AdminRoute'
import { AuthProvider } from './auth/AuthContext'
import { Login } from './pages/Login'

vi.mock('./api/auth', () => ({ login: vi.fn(), me: vi.fn().mockResolvedValue({ user: { id: 'u', name: 'User', email: 'user@example.com', role: 'user' } }), register: vi.fn() }))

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
    render(<MemoryRouter><AuthProvider><AdminRoute><p>Admin content</p></AdminRoute></AuthProvider></MemoryRouter>)
    expect(await screen.findByText(/not authorized|access denied/i)).toBeInTheDocument()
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
})
