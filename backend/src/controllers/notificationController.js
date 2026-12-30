const notificationService = require('../services/notificationService');

module.exports = {
  list: async (req, res) => res.json(await notificationService.list(req.user, req.valid.query)),
  markRead: async (req, res) =>
    res.json({ data: await notificationService.markRead(req.user, req.valid.params.id) }),
  markAllRead: async (req, res) => res.json({ data: await notificationService.markAllRead(req.user) }),
};
