import mongoose, { Schema, Document } from 'mongoose';

export interface IBooking extends Document {
  user: mongoose.Types.ObjectId;
  event: mongoose.Types.ObjectId;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  bookedAt: Date;
  status: 'confirmed' | 'cancelled';
}

const bookingSchema = new Schema<IBooking>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true },
    pricePerTicket: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    bookedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1 });
bookingSchema.index({ event: 1 });

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
