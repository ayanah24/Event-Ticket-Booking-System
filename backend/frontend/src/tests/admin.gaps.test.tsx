import {afterEach,describe,it,expect,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {Admin} from '../pages/Admin'
import {AuthProvider} from '../auth/AuthContext'
vi.mock('../api/events',()=>({listEvents:vi.fn(),createEvent:vi.fn(),updateEvent:vi.fn(),deleteEvent:vi.fn(),addSeats:vi.fn()}));vi.mock('../api/auth',()=>({me:vi.fn().mockResolvedValue({user:{id:'a',name:'Admin',email:'a@b.com',role:'admin'}}),login:vi.fn(),register:vi.fn()}))
import {listEvents,createEvent,deleteEvent,addSeats} from '../api/events';import {me} from '../api/auth'
const event={_id:'e1',eventCode:'E1',name:'Show',venue:'Hall',category:'concert',dateTime:'2030-06-01T18:00:00Z',price:100,seatsAvailable:5}
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks();localStorage.clear()})
function mount(){localStorage.setItem('token','admin');vi.mocked(me).mockResolvedValue({user:{id:'a',name:'Admin',email:'a@b.com',role:'admin'}});vi.mocked(listEvents).mockResolvedValue({events:[event]});return render(<MemoryRouter><AuthProvider><Admin/></AuthProvider></MemoryRouter>)}
describe('Admin action gaps',()=>{
it('confirms delete and calls API',async()=>{mount();vi.spyOn(window,'confirm').mockReturnValue(true);fireEvent.click(await screen.findByRole('button',{name:/delete/i}));await waitFor(()=>expect(deleteEvent).toHaveBeenCalledWith('e1'))})
it('submits number of seats',async()=>{mount();fireEvent.click((await screen.findAllByRole('button',{name:/add seats/i}))[0]);fireEvent.change(screen.getByLabelText(/number of seats/i),{target:{value:'7'}});fireEvent.click(screen.getByLabelText(/number of seats/i).closest('form')!.querySelectorAll('button')[1]);await waitFor(()=>expect(addSeats).toHaveBeenCalledWith('e1',7))})
it('shows duplicate event code conflict on field',async()=>{mount();vi.mocked(createEvent).mockRejectedValue({response:{status:409}});fireEvent.click(await screen.findByRole('button',{name:/new event/i}));for(const [label,value] of [['Event code','E2'],['Name','Name'],['Venue','Hall'],['Category','concert'],['Date and time','2030-06-01T18:00'],['Price','50'],['Seats','8']])fireEvent.change(screen.getByLabelText(label),{target:{value}});fireEvent.click(screen.getByRole('button',{name:/save event/i}));expect(await screen.findByLabelText(/event code/i)).toHaveAttribute('aria-invalid','true');expect(await screen.findByText(/already exists/i)).toBeInTheDocument()})
})
