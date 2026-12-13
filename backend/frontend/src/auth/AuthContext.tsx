import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import * as authApi from '../api/auth'
import { TOKEN_KEY } from '../api/client'
import type { User, Credentials } from '../api/auth'

type Auth = { user: User | null; token: string | null; loading: boolean; login: (c: Credentials) => Promise<User>; register: (d: {name:string}&Credentials) => Promise<void>; logout: () => void }
const Context = createContext<Auth | null>(null)
export function AuthProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null),[token,setToken]=useState<string|null>(localStorage.getItem(TOKEN_KEY)),[loading,setLoading]=useState(true)
 useEffect(()=>{ if(token) authApi.me().then(r=>setUser(r.user)).catch(()=>{localStorage.removeItem(TOKEN_KEY);setToken(null)}).finally(()=>setLoading(false)); else setLoading(false) },[])
 const login=async(c:Credentials)=>{const r=await authApi.login(c);localStorage.setItem(TOKEN_KEY,r.token);setToken(r.token);setUser(r.user);return r.user}
 const register=async(d:{name:string}&Credentials)=>{await authApi.register(d);await login(d)}
 const logout=()=>{localStorage.removeItem(TOKEN_KEY);setToken(null);setUser(null)}
 return <Context.Provider value={{user,token,loading,login,register,logout}}>{children}</Context.Provider>
}
export function useAuth(){const value=useContext(Context);if(!value)throw new Error('useAuth requires AuthProvider');return value}
