const { Schema, model } = require('mongoose');

const ROLES = ['admin', 'staff', 'customer'];
const POSITIONS = ['photographer', 'assistant', 'makeup', 'editor'];

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    // select: false để không vô tình trả mật khẩu băm qua API.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    positions: { type: [{ type: String, enum: POSITIONS }], default: [] },
    isActive: { type: Boolean, default: true },
    scheduleVersion: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.scheduleVersion;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = model('User', userSchema);
module.exports.ROLES = ROLES;
module.exports.POSITIONS = POSITIONS;
