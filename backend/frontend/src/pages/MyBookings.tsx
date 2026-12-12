import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { cancelBooking, myBookings } from '../api/bookings'
import { Navbar } from '../components/Navbar'

type Booking = { _id:string; tickets:number; totalPrice:number; bookedAt:string; status:string; canCancel:boolean; event:{name:string;venue:string;dateTime:string}|null }
const date = (value:string) => new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value))
const money = (value:number) => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value)

export function MyBookings(){
 const [bookings,setBookings]=useState<Booking[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('')
 const load=useCallback(async()=>{setLoading(true);setError('');try{const result=await myBookings();setBookings(result.bookings)}catch{setError('We could not load your bookings. Please try again.')}finally{setLoading(false)}},[])
 useEffect(()=>{void load()},[load])
 async function cancel(id:string){if(!window.confirm('Cancel this booking?'))return;try{await cancelBooking(id);toast.success('Booking cancelled');await load()}catch{toast.error('Could not cancel this booking. Please try again.')}}
 return <><Navbar/><main className="bookings-page"><header className="page-heading"><span className="eyebrow">YOUR PLANS</span><h1>My bookings</h1><p>All your upcoming experiences, in one place.</p></header>{loading?<div className="booking-list" aria-label="Loading bookings">{[1,2,3].map(n=><div className="booking-skeleton" key={n}/>)}</div>:error?<section className="booking-state" role="alert"><p>{error}</p><button onClick={()=>void load()}>Retry</button></section>:bookings.length===0?<section className="booking-state"><div className="empty-symbol">✦</div><h2>No bookings yet</h2><p>Your next great night is waiting to be found.</p><Link className="primary-link" to="/events">Browse events</Link></section>:<div className="booking-list">{bookings.map(b=><article className="booking-card" key={b._id}><div className="booking-event"><span className="eyebrow">{b.event?.venue??'Event details'}</span><h2>{b.event?.name??'Unavailable event'}</h2><p>{b.event?.dateTime?date(b.event.dateTime):'Event date unavailable'}</p></div><div className="booking-facts"><div><small>Tickets</small><strong>{b.tickets}</strong></div><div><small>Total paid</small><strong>{money(b.totalPrice)}</strong></div><div><small>Booked</small><strong>{date(b.bookedAt)}</strong></div><span className={`status-badge ${b.status==='confirmed'?'confirmed':'cancelled'}`}>{b.status}</span></div>{b.canCancel&&<button className="cancel-button" aria-label="Cancel booking" onClick={()=>void cancel(b._id)}>Cancel booking</button>}</article>)}</div>}</main></>
}
