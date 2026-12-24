const packageService = require('../services/packageService');

module.exports = {
  list: async (req, res) => res.json(await packageService.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await packageService.get(req.user, req.valid.params.id) }),
  create: async (req, res) =>
    res.status(201).json({ data: await packageService.create(req.valid.body, req.file) }),
  update: async (req, res) =>
    res.json({ data: await packageService.update(req.user, req.valid.params.id, req.valid.body, req.file) }),
  deactivate: async (req, res) =>
    res.json({ data: await packageService.deactivate(req.user, req.valid.params.id) }),
};
