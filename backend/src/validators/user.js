const { z } = require('zod');
const { ROLES, POSITIONS } = require('../models/User');
const { pageFields, text } = require('./common');

const fullName = text(100, 'Họ tên');
const email = z.string({ error: 'Email là bắt buộc' }).trim().toLowerCase().pipe(z.email('Email không hợp lệ'));
const phone = z.string({ error: 'Số điện thoại là bắt buộc' }).trim().regex(/^0\d{9}$/, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0');
// bcrypt chỉ dùng 72 byte đầu tiên nên phải giới hạn theo byte.
const password = z
  .string({ error: 'Mật khẩu là bắt buộc' })
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Mật khẩu quá dài');
const positions = z.array(z.enum(POSITIONS)).min(1, 'Chọn ít nhất một vị trí').transform((v) => [...new Set(v)]);

module.exports = {
  register: z.object({ fullName, email, phone, password }),
  login: z.object({ email, password: z.string({ error: 'Mật khẩu là bắt buộc' }).min(1, 'Mật khẩu là bắt buộc') }),
  updateMe: z.object({ fullName, phone }).partial(),
  changePassword: z.object({ currentPassword: z.string(), newPassword: password }),
  createStaff: z.object({ fullName, email, phone, password, positions }),
  updateUser: z.object({ fullName, phone, positions }).partial(),
  setStatus: z.object({ isActive: z.boolean() }),
  listUsers: z.object({
    ...pageFields,
    role: z.enum(ROLES).optional(),
    position: z.enum(POSITIONS).optional(),
    q: z.string().trim().max(100).optional(),
  }),
};
