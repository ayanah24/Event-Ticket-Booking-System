import { api } from './client'
export type User = { id: string; name: string; email: string; role: 'user' | 'admin' }
export type Credentials = { email: string; password: string }
export async function login(data: Credentials) { return (await api.post('/auth/login', data)).data as { token: string; user: User } }
export async function register(data: { name: string } & Credentials) { return (await api.post('/auth/register', data)).data as { user: User } }
export async function me() { return (await api.get('/auth/me')).data as { user: User } }
