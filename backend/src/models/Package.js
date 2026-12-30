const { Schema, model } = require('mongoose');
const { depositAmount } = require('../utils/money');

const CATEGORIES = ['portrait', 'wedding', 'family', 'event', 'product'];
const integer = { validator: Number.isInteger, message: '{PATH} phải là số nguyên' };

const packageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    price: { type: Number, required: true, min: 0, validate: integer },
    durationMinutes: { type: Number, required: true, min: 1, validate: integer },
    includedPhotos: { type: Number, required: true, min: 1, validate: integer },
    extraPhotoPrice: { type: Number, required: true, min: 0, validate: integer },
    maxRevisions: { type: Number, required: true, min: 0, validate: integer },
    coverImage: {
      type: new Schema({ publicId: String, url: String }, { _id: false }),
      default: null,
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        ret.depositAmount = depositAmount(ret.price); // Để khách thấy tiền cọc trước khi đặt.
        return ret;
      },
    },
  }
);

module.exports = model('Package', packageSchema);
module.exports.CATEGORIES = CATEGORIES;
