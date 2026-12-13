import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../auth/AuthContext'
import { AdminRoute } from '../components/AdminRoute'
import { Navbar } from '../components/Navbar'

vi.mock('../api/auth', () => ({
  login: vi.fn(), register: vi.fn(), me: vi.fn(),
}))
import { me } from '../api/auth'
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear() })

const renderNavbar = (role: 'admin' | 'user') => {
  localStorage.setItem('token', 'session-token')
  vi.mocked(me).mockResolvedValue({ user: { id: 'u', name: 'Casey', email: 'casey@example.com', role } })
  return render(<MemoryRouter initialEntries={['/admin']}><AuthProvider><Navbar/></AuthProvider></MemoryRouter>)
}

describe('Admin access', () => {
  it('shows the Admin link and badge for admins', async () => {
    renderNavbar('admin')
    expect(await screen.findByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
    expect(screen.getByText('Admin', { selector: '.role-badge' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('aria-current', 'page')
  })

  it('hides the Admin link and badge for regular users', async () => {
    renderNavbar('user')
    await screen.findByText('Casey')
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    expect(screen.queryByText('Admin', { selector: '.role-badge' })).not.toBeInTheDocument()
  })

  it('redirects a non-admin to the home route', async () => {
    localStorage.setItem('token', 'session-token')
    vi.mocked(me).mockResolvedValue({ user: { id:'u',name:'Casey',email:'casey@example.com',role:'user' } })
    render(<MemoryRouter initialEntries={['/admin']}><AuthProvider><Routes>
      <Route path="/" element={<p>Home page</p>}/>
      <Route path="/admin" element={<AdminRoute><p>Admin page</p></AdminRoute>}/>
    </Routes></AuthProvider></MemoryRouter>)
    expect(await screen.findByText('Home page')).toBeInTheDocument()
  })

  it('does not redirect while session restoration is loading', async () => {
    localStorage.setItem('token', 'session-token')
    vi.mocked(me).mockReturnValue(new Promise(() => {}))
    render(<MemoryRouter initialEntries={['/admin']}><AuthProvider><Routes>
      <Route path="/" element={<p>Home page</p>}/>
      <Route path="/login" element={<p>Login page</p>}/>
      <Route path="/admin" element={<AdminRoute><p>Admin page</p></AdminRoute>}/>
    </Routes></AuthProvider></MemoryRouter>)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(screen.queryByText('Home page')).not.toBeInTheDocument()
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
  })
})
