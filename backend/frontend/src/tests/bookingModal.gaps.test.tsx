import {afterEach,describe,it,expect,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {BookingModal} from '../components/BookingModal'
import type {Event} from '../api/events'
vi.mock('../api/bookings',()=>({createBooking:vi.fn()}));import {createBooking} from '../api/bookings'
const event:Event={_id:'e1',eventCode:'E1',name:'Show',venue:'Hall',category:'concert',dateTime:'2030-06-01T18:00:00Z',price:120,seatsAvailable:4}
afterEach(()=>{cleanup();vi.clearAllMocks()})
it('shows server booking error inline and keeps dialog open',async()=>{vi.mocked(createBooking).mockRejectedValue({response:{data:{message:'Not enough seats available'}}});const close=vi.fn();render(<BookingModal event={event} onClose={close} onBooked={vi.fn()}/>);fireEvent.click(screen.getByRole('button',{name:/confirm booking/i}));expect(await screen.findByRole('alert')).toHaveTextContent(/not enough seats/i);expect(screen.getByRole('dialog')).toBeInTheDocument();expect(close).not.toHaveBeenCalled();await waitFor(()=>expect(createBooking).toHaveBeenCalled())})
