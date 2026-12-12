import {afterEach,describe,it,expect,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {Events} from '../pages/Events'
vi.mock('../api/events',()=>({listEvents:vi.fn(),searchEvents:vi.fn()}));vi.mock('../components/Navbar',()=>({Navbar:()=>null}));import {listEvents} from '../api/events'
afterEach(()=>{cleanup();vi.clearAllMocks()})
it('shows event API error with retry and retries the request',async()=>{vi.mocked(listEvents).mockRejectedValueOnce(Error()).mockResolvedValueOnce({events:[]});render(<MemoryRouter><Events debounceMs={0}/></MemoryRouter>);fireEvent.click(await screen.findByRole('button',{name:/retry/i}));await waitFor(()=>expect(listEvents).toHaveBeenCalledTimes(2));expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument()})
