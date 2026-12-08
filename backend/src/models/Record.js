import mongoose from 'mongoose';

const recordSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Record title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    resultDigit: {
      type: Number,
      required: [true, 'Result digit is required'],
      min: [0, 'Result digit must be between 0 and 9'],
      max: [9, 'Result digit must be between 0 and 9'],
      validate: {
        validator: Number.isInteger,
        message: 'Result digit must be an integer',
      },
    },
    digitTotals: {
      type: Map,
      of: Number,
      required: [true, 'Digit totals map is required'],
      default: {},
    },
    grandTotal: {
      type: Number,
      required: [true, 'Grand total is required'],
      min: [0, 'Grand total cannot be negative'],
    },
    lose: {
      type: Number,
      required: [true, 'Lose amount is required'],
      min: [0, 'Lose amount cannot be negative'],
    },
    profit: {
      type: Number,
      required: [true, 'Profit/Hisab amount is required'],
    },
    hisab: {
      type: Number,
      required: [true, 'Hisab amount is required'],
    },
    netPnL: {
      type: Number,
      default: 0,
    },
    dateFormatted: {
      type: String,
      required: true,
      trim: true,
    },
    timeFormatted: {
      type: String,
      trim: true,
    },
    dateISO: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    timestamp: {
      type: Number,
      required: true,
      index: true,
      default: () => Date.now(),
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        // Convert Map to plain object for frontend compatibility if it's a Map
        if (ret.digitTotals instanceof Map) {
          ret.digitTotals = Object.fromEntries(ret.digitTotals);
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        if (ret.digitTotals instanceof Map) {
          ret.digitTotals = Object.fromEntries(ret.digitTotals);
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes for rapid searching and sorting
recordSchema.index({ dateISO: 1, timestamp: -1 });
recordSchema.index({ resultDigit: 1 });
recordSchema.index({ title: 'text' });

const Record = mongoose.model('Record', recordSchema);

export default Record;
