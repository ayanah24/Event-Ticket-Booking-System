import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
export function Navbar(){const {user,logout}=useAuth(),[open,setOpen]=useState(false);return <header className="navbar"><Link className="brand" to="/events">EVENTIDE<span>.</span></Link><button className="hamburger" aria-label="Toggle menu" onClick={()=>setOpen(!open)}>☰</button><nav className={open?'nav-links open':'nav-links'}><Link to="/events">Events</Link><Link to="/bookings">My Bookings</Link>{user?.role==='admin'&&<Link to="/admin">Admin</Link>}<span>{user?.name}</span><button className="logout" onClick={logout}>Log out</button></nav></header>}
