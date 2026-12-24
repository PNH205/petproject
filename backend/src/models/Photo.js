const { Schema, model } = require('mongoose');

const imageFields = {
  publicId: { type: String, required: true },
  format: { type: String, required: true }, // Cần khi tạo URL tải bản đầy đủ.
  width: { type: Number, required: true },
  height: { type: Number, required: true },
  bytes: { type: Number, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  uploadedAt: { type: Date, required: true },
};

// Không trả thẳng model này qua API; dùng `present` của photoService để không lộ publicId.
const photoSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    fileName: { type: String, required: true },
    draft: { type: new Schema(imageFields, { _id: false }), required: true },
    selected: { type: Boolean, default: false },
    selectionNote: { type: String, default: '' },
    final: {
      type: new Schema({ ...imageFields, version: { type: Number, required: true } }, { _id: false }),
      default: null,
    },
    revision: {
      requested: { type: Boolean, default: false },
      note: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

photoSchema.index({ bookingId: 1, selected: 1 });

module.exports = model('Photo', photoSchema);
