const { z } = require('zod');
const { pageFields, flag } = require('./common');

module.exports = {
  setSelection: z.object({
    selected: z.boolean({ error: 'Trạng thái chọn phải là true hoặc false' }),
    note: z.string({ error: 'Ghi chú không hợp lệ' }).trim().max(500, 'Ghi chú quá dài').optional(),
  }),
  listPhotos: z.object({
    ...pageFields,
    limit: z.coerce.number().int().min(1).max(100).default(30),
    selected: flag.optional(),
  }),
};
