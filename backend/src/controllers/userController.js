const userService = require('../services/userService');

module.exports = {
  list: async (req, res) => res.json(await userService.list(req.valid.query)),
  create: async (req, res) => res.status(201).json({ data: await userService.createStaff(req.valid.body) }),
  update: async (req, res) => res.json({ data: await userService.update(req.valid.params.id, req.valid.body) }),
  setStatus: async (req, res) =>
    res.json({ data: await userService.setStatus(req.user, req.valid.params.id, req.valid.body.isActive) }),
};
