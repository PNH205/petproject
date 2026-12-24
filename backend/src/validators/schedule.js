const { z } = require('zod');
const { POSITIONS } = require('../models/User');
const { objectId, date, dateTime } = require('./common');

module.exports = {
  listSchedules: z
    .object({ from: date, to: date, staffId: objectId.optional() })
    .refine((v) => v.from <= v.to, { path: ['to'], message: 'Ngày kết thúc không được trước ngày bắt đầu' }),
  availableStaff: z.object({
    startAt: dateTime,
    endAt: dateTime,
    position: z.enum(POSITIONS, { error: 'Vị trí không hợp lệ' }).optional(),
    excludeBookingId: objectId.optional(),
  }),
  createDayOff: z.object({
    staffId: objectId.optional(),
    startAt: dateTime,
    endAt: dateTime,
    note: z.string().trim().max(500, 'Lý do quá dài').optional(),
  }),
};
