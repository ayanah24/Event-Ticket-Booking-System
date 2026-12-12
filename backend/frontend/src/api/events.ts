import { api } from './client'
export type Event = { _id: string; eventCode: string; name: string; venue: string; category: string; dateTime: string; price: number; seatsAvailable: number }
export async function listEvents() { return (await api.get('/events')).data as { events: Event[] } }
export async function getEvent(id: string) { return (await api.get(`/events/${id}`)).data as { event: Event } }
export async function searchEvents(params: Record<string, string | number>) { return (await api.get('/events/search', { params })).data as { events: Event[] } }
export async function createEvent(data: Partial<Event>) { return (await api.post('/events', data)).data as { event: Event } }
export async function updateEvent(id: string, data: Partial<Event>) { return (await api.put(`/events/${id}`, data)).data as { event: Event } }
export async function deleteEvent(id: string) { return api.delete(`/events/${id}`) }
export async function addSeats(id: string, seats: number) { return (await api.post(`/events/${id}/add-seats`, { seats })).data as { event: Event } }
