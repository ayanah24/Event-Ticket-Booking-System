import {afterEach,describe,it,expect,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {MyBookings} from '../pages/MyBookings'
vi.mock('../api/bookings',()=>({myBookings:vi.fn(),cancelBooking:vi.fn()}));vi.mock('../components/Navbar',()=>({Navbar:()=>null}))
import {myBookings,cancelBooking} from '../api/bookings'
const row={_id:'b1',tickets:2,totalPrice:200,bookedAt:'2030-01-01T00:00:00Z',status:'confirmed',canCancel:true,event:{name:'Show',venue:'Hall',dateTime:'2030-02-01T00:00:00Z'}}
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks()})
describe('MyBookings gaps',()=>{
it('hides Cancel when canCancel is false',async()=>{vi.mocked(myBookings).mockResolvedValue({bookings:[{...row,canCancel:false}]});render(<MemoryRouter><MyBookings/></MemoryRouter>);await screen.findByText('Show');expect(screen.queryByRole('button',{name:/cancel booking/i})).not.toBeInTheDocument()})
it('confirms cancellation, calls API and refreshes list',async()=>{vi.mocked(myBookings).mockResolvedValue({bookings:[row]});vi.mocked(cancelBooking).mockResolvedValue({});vi.spyOn(window,'confirm').mockReturnValue(true);render(<MemoryRouter><MyBookings/></MemoryRouter>);fireEvent.click(await screen.findByRole('button',{name:/cancel booking/i}));await waitFor(()=>expect(cancelBooking).toHaveBeenCalledWith('b1'));await waitFor(()=>expect(myBookings).toHaveBeenCalledTimes(2))})
it('shows retry on load error and retries',async()=>{vi.mocked(myBookings).mockRejectedValueOnce(Error()).mockResolvedValueOnce({bookings:[]});render(<MemoryRouter><MyBookings/></MemoryRouter>);fireEvent.click(await screen.findByRole('button',{name:/retry/i}));await waitFor(()=>expect(myBookings).toHaveBeenCalledTimes(2));expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument()})
})
