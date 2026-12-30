const { z } = require('zod');
const { date } = require('./common');

module.exports = {
  overview: z
    .object({ from: date, to: date })
    .refine((v) => v.from <= v.to, { path: ['to'], message: 'Ngày kết thúc không được trước ngày bắt đầu' }),
};
