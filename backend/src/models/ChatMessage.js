import mongoose from 'mongoose';

const lineDetailSchema = new mongoose.Schema(
  {
    digits: [Number],
    amount: Number,
    total: Number,
    raw: String,
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    messageId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    userName: {
      type: String,
      required: true,
    },
    userColor: {
      type: String,
      default: 'indigo',
    },
    userAvatar: {
      type: String,
      default: 'U',
    },
    rawText: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['calculation', 'chat'],
      default: 'chat',
    },
    digits: [Number],
    amountPerDigit: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    timestamp: {
      type: Number,
      required: true,
      index: true,
      default: () => Date.now(),
    },
    previousTotals: {
      type: Map,
      of: Number,
    },
    lineDetails: [lineDetailSchema],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret.messageId || (ret._id ? ret._id.toString() : '');
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

chatMessageSchema.index({ timestamp: 1 });

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
export default ChatMessage;
