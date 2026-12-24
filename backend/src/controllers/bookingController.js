const bookingService = require('../services/bookingService');

module.exports = {
  create: async (req, res) =>
    res.status(201).json({ data: await bookingService.create(req.user, req.valid.body) }),
  list: async (req, res) => res.json(await bookingService.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await bookingService.get(req.user, req.valid.params.id) }),
  update: async (req, res) =>
    res.json({ data: await bookingService.update(req.user, req.valid.params.id, req.valid.body) }),
  confirm: async (req, res) =>
    res.json({ data: await bookingService.confirm(req.user, req.valid.params.id, req.valid.body) }),
  reject: async (req, res) =>
    res.json({ data: await bookingService.reject(req.user, req.valid.params.id, req.valid.body.reason) }),
  cancel: async (req, res) =>
    res.json({ data: await bookingService.cancel(req.user, req.valid.params.id, req.valid.body.reason) }),
  reschedule: async (req, res) =>
    res.json({ data: await bookingService.reschedule(req.user, req.valid.params.id, req.valid.body) }),
  setEditor: async (req, res) =>
    res.json({ data: await bookingService.setEditor(req.user, req.valid.params.id, req.valid.body.editorId) }),
  markShot: async (req, res) =>
    res.json({ data: await bookingService.markShot(req.user, req.valid.params.id) }),
  publishDraft: async (req, res) =>
    res.json({ data: await bookingService.publishDraft(req.user, req.valid.params.id) }),
  submitSelection: async (req, res) =>
    res.json({ data: await bookingService.submitSelection(req.user, req.valid.params.id) }),
  reopenSelection: async (req, res) =>
    res.json({ data: await bookingService.reopenSelection(req.user, req.valid.params.id, req.valid.body.reason) }),
  publishFinal: async (req, res) =>
    res.json({ data: await bookingService.publishFinal(req.user, req.valid.params.id) }),
  requestRevision: async (req, res) =>
    res.json({ data: await bookingService.requestRevision(req.user, req.valid.params.id) }),
  approve: async (req, res) =>
    res.json({ data: await bookingService.approve(req.user, req.valid.params.id) }),
  deliver: async (req, res) =>
    res.json({ data: await bookingService.deliver(req.user, req.valid.params.id) }),
  logs: async (req, res) => res.json({ data: await bookingService.logs(req.user, req.valid.params.id) }),
};
