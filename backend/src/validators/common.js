const { z } = require('zod');

const idParams = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i, 'Mã không hợp lệ') });

const pageFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const text = (max, label) =>
  z.string({ error: `${label} là bắt buộc` }).trim().min(1, `${label} là bắt buộc`).max(max);

// multipart/form-data gửi mọi giá trị dưới dạng chuỗi.
const wholeNumber = (min, label) =>
  z
    .union([z.number(), z.string().trim().regex(/^\d+$/).transform(Number)], {
      error: `${label} phải là số nguyên`,
    })
    .pipe(z.number().int(`${label} phải là số nguyên`).min(min, `${label} phải từ ${min} trở lên`));

const flag = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);

module.exports = { idParams, pageFields, text, wholeNumber, flag };
