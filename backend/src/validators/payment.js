const { z } = require('zod');
const { TYPES, METHODS } = require('../models/Payment');
const { wholeNumber } = require('./common');

const MAX_AMOUNT = 1_000_000_000_000;

module.exports = {
  createPayment: z.object({
    type: z.enum(TYPES, { error: 'Loại khoản tiền không hợp lệ' }),
    method: z.enum(METHODS, { error: 'Hình thức không hợp lệ' }),
    amount: wholeNumber(1, 'Số tiền').refine((v) => v <= MAX_AMOUNT, 'Số tiền quá lớn'),
    note: z.string().trim().max(500, 'Ghi chú quá dài').optional(),
  }),
};
