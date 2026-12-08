import mongoose from 'mongoose';

const digitAmountEntrySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    amount: { type: Number, required: true },
    addedAt: { type: Number, default: () => Date.now() },
  },
  { _id: false }
);

const digitDataSchema = new mongoose.Schema(
  {
    digit: { type: Number, required: true, min: 0, max: 9 },
    total: { type: Number, default: 0 },
    entries: [digitAmountEntrySchema],
  },
  { _id: false }
);

const draftSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'active_draft',
    },
    digits: {
      type: [digitDataSchema],
      default: () =>
        Array.from({ length: 10 }, (_, i) => ({
          digit: i,
          total: 0,
          entries: [],
        })),
    },
    selectedResultDigit: {
      type: Number,
      default: null,
      nullable: true,
    },
    quickMessages: {
      type: Array,
      default: [],
    },
    updatedAt: {
      type: Number,
      default: () => Date.now(),
    },
  },
  {
    timestamps: true,
  }
);

const Draft = mongoose.model('Draft', draftSchema);

export default Draft;
