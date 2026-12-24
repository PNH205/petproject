const scheduleService = require('../services/scheduleService');

module.exports = {
  list: async (req, res) => res.json({ data: await scheduleService.list(req.user, req.valid.query) }),
  availableStaff: async (req, res) => res.json({ data: await scheduleService.availableStaff(req.valid.query) }),
  createDayOff: async (req, res) =>
    res.status(201).json({ data: await scheduleService.createDayOff(req.user, req.valid.body) }),
  deleteDayOff: async (req, res) => {
    await scheduleService.deleteDayOff(req.user, req.valid.params.id);
    res.json({ data: { message: 'Đã xóa ca nghỉ' } });
  },
};
