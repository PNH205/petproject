const { z } = require('zod');
const { pageFields, flag, objectId } = require('./common');

const note = z.string({ error: 'Ghi chú không hợp lệ' }).trim().max(500, 'Ghi chú quá dài').optional();

module.exports = {
  // multipart gửi một giá trị dưới dạng chuỗi, nhiều giá trị dưới dạng mảng.
  uploadPhotos: z.object({
    photoIds: z.union([z.array(objectId), objectId.transform((v) => [v])], { error: 'Mã ảnh không hợp lệ' }).optional(),
  }),
  setSelection: z.object({
    selected: z.boolean({ error: 'Trạng thái chọn phải là true hoặc false' }),
    note,
  }),
  setRevision: z
    .object({ requested: z.boolean({ error: 'Trạng thái cần sửa phải là true hoặc false' }), note })
    .refine((v) => !v.requested || v.note, { path: ['note'], error: 'Cần ghi rõ nội dung muốn sửa' }),
  downloadPhoto: z.object({ type: z.enum(['draft', 'final'], { error: 'Loại ảnh phải là draft hoặc final' }) }),
  listPhotos: z.object({
    ...pageFields,
    limit: z.coerce.number().int().min(1).max(100).default(30),
    selected: flag.optional(),
  }),
};
