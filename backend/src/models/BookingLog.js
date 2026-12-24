const { Schema, model } = require('mongoose');

// Nhật ký chỉ được thêm, không có API sửa hay xóa (BR-11).
const bookingLogSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: null },
    note: { type: String, default: '' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

bookingLogSchema.virtual('actor', {
  ref: 'User', localField: 'actorId', foreignField: '_id', justOne: true,
});

bookingLogSchema.index({ bookingId: 1, createdAt: 1 });

module.exports = model('BookingLog', bookingLogSchema);
