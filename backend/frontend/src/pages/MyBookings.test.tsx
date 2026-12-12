import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MyBookings } from './MyBookings'

vi.mock('../api/bookings', () => ({ myBookings: vi.fn(), cancelBooking: vi.fn() }))
vi.mock('../components/Navbar', () => ({ Navbar: () => null }))
import { myBookings, cancelBooking } from '../api/bookings'
const booking = { _id:'b1', tickets:2, totalPrice:2400, bookedAt:'2030-01-01T10:00:00Z', status:'confirmed', canCancel:true, event:{name:'Jazz Night',venue:'Blue Room',dateTime:'2030-06-01T18:00:00Z'} }
afterEach(()=>{cleanup();vi.clearAllMocks()})
describe('MyBookings',()=>{
 it('shows cancel only when server canCancel is true',async()=>{vi.mocked(myBookings).mockResolvedValue({bookings:[booking,{...booking,_id:'b2',canCancel:false,status:'cancelled'}]});render(<MemoryRouter><MyBookings/></MemoryRouter>);expect(await screen.findAllByRole('button',{name:/cancel booking/i})).toHaveLength(1)})
 it('confirms cancellation, calls API and reloads bookings',async()=>{vi.mocked(myBookings).mockResolvedValue({bookings:[booking]});vi.mocked(cancelBooking).mockResolvedValue({});vi.spyOn(window,'confirm').mockReturnValue(true);render(<MemoryRouter><MyBookings/></MemoryRouter>);fireEvent.click(await screen.findByRole('button',{name:/cancel booking/i}));await waitFor(()=>expect(cancelBooking).toHaveBeenCalledWith('b1'));expect(myBookings).toHaveBeenCalledTimes(2)})
 it('shows an empty state and a browse events link',async()=>{vi.mocked(myBookings).mockResolvedValue({bookings:[]});render(<MemoryRouter><MyBookings/></MemoryRouter>);expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();expect(screen.getByRole('link',{name:/browse events/i})).toHaveAttribute('href','/events')})
})
