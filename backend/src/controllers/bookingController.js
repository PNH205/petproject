const bookingService = require('../services/bookingService');

module.exports = {
  create: async (req, res) =>
    res.status(201).json({ data: await bookingService.create(req.user, req.valid.body) }),
  list: async (req, res) => res.json(await bookingService.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await bookingService.get(req.user, req.valid.params.id) }),
  update: async (req, res) =>
    res.json({ data: await bookingService.update(req.user, req.valid.params.id, req.valid.body) }),
  logs: async (req, res) => res.json({ data: await bookingService.logs(req.user, req.valid.params.id) }),
};
