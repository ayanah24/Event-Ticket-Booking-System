import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Events } from './Events'

vi.mock('../api/events', () => ({ listEvents: vi.fn(), searchEvents: vi.fn() }))
vi.mock('../components/Navbar', () => ({ Navbar: () => null }))
import { listEvents, searchEvents } from '../api/events'
const sample = { _id:'1', eventCode:'EVT1', name:'Jazz Night', venue:'Blue Room', category:'concert', dateTime:'2030-06-01T18:00:00.000Z', price:1500, seatsAvailable:25 }
afterEach(()=>{cleanup();vi.clearAllMocks()})
describe('Events dashboard',()=>{
 it('renders event cards with formatted price and details',async()=>{vi.mocked(listEvents).mockResolvedValue({events:[sample]});render(<MemoryRouter><Events/></MemoryRouter>);expect(await screen.findByText('Jazz Night')).toBeInTheDocument();expect(screen.getByText(/₹1,500/)).toBeInTheDocument();expect(screen.getByText('Blue Room')).toBeInTheDocument()})
 it('shows sold out badge for events with no seats',async()=>{vi.mocked(listEvents).mockResolvedValue({events:[{...sample,seatsAvailable:0}]});render(<MemoryRouter><Events/></MemoryRouter>);expect(await screen.findByText('SOLD OUT')).toBeInTheDocument()})
 it('shows the empty state when no events match',async()=>{vi.mocked(listEvents).mockResolvedValue({events:[]});render(<MemoryRouter><Events/></MemoryRouter>);expect(await screen.findByText('No events match your filters')).toBeInTheDocument()})
 it('sends filter values to search API after debounce',async()=>{vi.mocked(listEvents).mockResolvedValue({events:[]});vi.mocked(searchEvents).mockResolvedValue({events:[sample]});render(<MemoryRouter><Events debounceMs={0}/></MemoryRouter>);await screen.findByText('No events match your filters');fireEvent.change(screen.getByLabelText('Name'),{target:{value:'Jazz'}});await waitFor(()=>expect(searchEvents).toHaveBeenCalledWith(expect.objectContaining({name:'Jazz'})))})
})
