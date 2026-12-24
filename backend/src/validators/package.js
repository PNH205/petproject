const { z } = require('zod');
const { CATEGORIES } = require('../models/Package');
const { pageFields, text, wholeNumber, flag } = require('./common');

const fields = z.object({
  name: text(150, 'Tên gói'),
  description: text(3000, 'Mô tả'),
  category: z.enum(CATEGORIES, { error: 'Loại gói không hợp lệ' }),
  price: wholeNumber(0, 'Giá'),
  durationMinutes: wholeNumber(1, 'Thời lượng'),
  includedPhotos: wholeNumber(1, 'Số ảnh đi kèm'),
  extraPhotoPrice: wholeNumber(0, 'Giá ảnh thêm'),
  maxRevisions: wholeNumber(0, 'Số lượt sửa'),
});

module.exports = {
  createPackage: fields,
  updatePackage: fields.extend({ isActive: flag }).partial(),
  listPackages: z.object({
    ...pageFields,
    category: z.enum(CATEGORIES).optional(),
    includeInactive: flag.default(false),
  }),
};
