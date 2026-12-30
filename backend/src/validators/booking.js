const { z } = require('zod');
const { STATUSES, SLOTS, LOCATION_TYPES } = require('../models/Booking');
const { CREW_POSITIONS } = require('../models/CrewSchedule');
const { pageFields, text, wholeNumber, objectId, date, dateTime, flag } = require('./common');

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
  createBooking: details.extend({ packageId: objectId }),
  updateBooking: details.partial(),
  // Thành phần ekip và giờ hợp lệ là quy tắc nghiệp vụ, kiểm tra ở service.
  setSchedule: z.object({
    startAt: dateTime,
    endAt: dateTime,
    crew: z
      .array(
        z.object({ staffId: objectId, position: z.enum(CREW_POSITIONS, { error: 'Vị trí không hợp lệ' }) }),
        { error: 'Ekip là bắt buộc' }
      )
      .max(20, 'Ekip quá đông'),
    editorId: objectId,
  }),
  setEditor: z.object({ editorId: objectId }),
  withReason: z.object({ reason: text(500, 'Lý do') }),
  listBookings: z.object({
    ...pageFields,
    status: z.enum(STATUSES).optional(),
    q: z.string().trim().max(100).optional(),
    pendingPayment: flag.default(false),
    from: date.optional(),
    to: date.optional(),
  }),
};
