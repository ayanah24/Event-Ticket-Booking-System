import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BookingModal } from '../components/BookingModal'
import type { Event } from '../api/events'

vi.mock('../api/bookings', () => ({ createBooking: vi.fn() }))
import { createBooking } from '../api/bookings'
const event: Event = { _id:'e1',eventCode:'E1',name:'Jazz Night',venue:'Blue Room',category:'concert',dateTime:'2030-06-01T18:00:00Z',price:1200,seatsAvailable:6 }
afterEach(()=>{cleanup();vi.clearAllMocks()})
describe('BookingModal',()=>{
 it('disables booking for sold out and started events',()=>{const {rerender}=render(<BookingModal event={{...event,seatsAvailable:0}} onClose={vi.fn()} onBooked={vi.fn()}/>);expect(screen.getByRole('button',{name:/sold out/i})).toBeDisabled();rerender(<BookingModal event={{...event,dateTime:'2020-01-01T00:00:00Z'}} onClose={vi.fn()} onBooked={vi.fn()}/>);expect(screen.getByRole('button',{name:/event started/i})).toBeDisabled()})
 it('caps the stepper at min(seats, 10)',()=>{render(<BookingModal event={{...event,seatsAvailable:20}} onClose={vi.fn()} onBooked={vi.fn()}/>);const plus=screen.getByRole('button',{name:/increase tickets/i});for(let i=0;i<9;i++)fireEvent.click(plus);expect(screen.getByLabelText('Ticket count')).toHaveTextContent('10');expect(plus).toBeDisabled()})
 it('calculates live total price',()=>{render(<BookingModal event={event} onClose={vi.fn()} onBooked={vi.fn()}/>);fireEvent.click(screen.getByRole('button',{name:/increase tickets/i}));expect(screen.getByText(/₹2,400/)).toBeInTheDocument()})
 it('submits selected tickets and invokes success callback',async()=>{vi.mocked(createBooking).mockResolvedValue({});const onBooked=vi.fn();render(<BookingModal event={event} onClose={vi.fn()} onBooked={onBooked}/>);fireEvent.click(screen.getByRole('button',{name:/increase tickets/i}));fireEvent.click(screen.getByRole('button',{name:/confirm booking/i}));await waitFor(()=>expect(createBooking).toHaveBeenCalledWith('e1',{tickets:2}));expect(onBooked).toHaveBeenCalled()})
})
