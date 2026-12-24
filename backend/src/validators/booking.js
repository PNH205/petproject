const { z } = require('zod');
const { STATUSES, SLOTS, LOCATION_TYPES } = require('../models/Booking');
const { pageFields, wholeNumber, idParams } = require('./common');

const date = z.iso.date('Ngày phải có dạng YYYY-MM-DD');

// Ngày quá khứ và địa chỉ bắt buộc là quy tắc nghiệp vụ, kiểm tra ở bookingService.
const details = z.object({
  preferredDate: date,
  preferredSlot: z.enum(SLOTS, { error: 'Buổi chụp không hợp lệ' }),
  locationType: z.enum(LOCATION_TYPES, { error: 'Loại địa điểm không hợp lệ' }),
  address: z.string().trim().max(300, 'Địa chỉ quá dài').optional(),
  peopleCount: wholeNumber(1, 'Số người'),
  customerNote: z.string().trim().max(1000, 'Ghi chú quá dài').optional(),
});

module.exports = {
  createBooking: details.extend({ packageId: idParams.shape.id }),
  updateBooking: details.partial(),
  listBookings: z.object({
    ...pageFields,
    status: z.enum(STATUSES).optional(),
    q: z.string().trim().max(100).optional(),
    from: date.optional(),
    to: date.optional(),
  }),
};
