import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
export function Navbar(){const {user,logout}=useAuth(),[open,setOpen]=useState(false);return <header className="navbar"><Link className="brand" to="/events">EVENTIDE<span>.</span></Link><button className="hamburger" aria-label="Toggle menu" aria-expanded={open} onClick={()=>setOpen(!open)}>☰</button><nav className={open?'nav-links open':'nav-links'}><NavLink to="/events">Events</NavLink><NavLink to="/bookings">My Bookings</NavLink>{user?.role==='admin'&&<NavLink to="/admin">Admin</NavLink>}<span>{user?.name}{user?.role==='admin'&&<small className="role-badge">Admin</small>}</span><button className="logout" onClick={logout}>Log out</button></nav></header>}
