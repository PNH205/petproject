const paymentService = require('../services/paymentService');

module.exports = {
  list: async (req, res) => res.json({ data: await paymentService.list(req.user, req.valid.params.id) }),
  qr: async (req, res) => res.json({ data: await paymentService.qr(req.user, req.valid.params.id) }),
  claim: async (req, res) =>
    res.status(201).json({ data: await paymentService.claim(req.user, req.valid.params.id) }),
  create: async (req, res) =>
    res.status(201).json({ data: await paymentService.create(req.user, req.valid.params.id, req.valid.body) }),
  confirm: async (req, res) => res.json({ data: await paymentService.confirm(req.user, req.valid.params.id) }),
  reject: async (req, res) =>
    res.json({ data: await paymentService.reject(req.user, req.valid.params.id, req.valid.body.reason) }),
  voidPayment: async (req, res) =>
    res.json({ data: await paymentService.voidPayment(req.user, req.valid.params.id, req.valid.body.reason) }),
};
