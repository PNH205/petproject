const { Schema, model } = require('mongoose');

const TYPES = ['deposit', 'payment', 'refund'];
const METHODS = ['cash', 'bank_transfer'];
const STATUSES = ['pending', 'confirmed', 'rejected', 'voided'];

const paymentSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    type: { type: String, enum: TYPES, required: true },
    method: { type: String, enum: METHODS, required: true },
    amount: {
      type: Number, required: true, min: 1,
      validate: { validator: Number.isInteger, message: '{PATH} phải là số nguyên' },
    },
    note: { type: String, default: '' },
    status: { type: String, enum: STATUSES, required: true }, // Chỉ `confirmed` được tính vào tổng (BR-13).
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reason: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

paymentSchema.index({ bookingId: 1, createdAt: 1 });
// Mỗi đơn chỉ có một khoản chờ đối soát.
paymentSchema.index({ bookingId: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });

module.exports = model('Payment', paymentSchema);
Object.assign(module.exports, { TYPES, METHODS });
