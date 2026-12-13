import mongoose from 'mongoose';
import { MAX_EVENT_PRICE, MAX_EVENT_SEATS } from '../validators/limits';

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['concert', 'conference', 'sports', 'theatre'],
    },
    dateTime: {
      type: Date,
      required: true,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_EVENT_PRICE,
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_EVENT_SEATS,
      validate: {
        validator: Number.isInteger,
        message: '{VALUE} is not an integer value',
      },
    },
  },
  { timestamps: true }
);

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
