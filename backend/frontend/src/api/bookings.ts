import { api } from './client'
export async function createBooking(eventId: string, payload: { tickets: number }) { return (await api.post(`/events/${eventId}/book`, payload)).data }
export async function myBookings() { return (await api.get('/bookings/me')).data }
export async function cancelBooking(id: string) { return (await api.post(`/bookings/${id}/cancel`)).data }
