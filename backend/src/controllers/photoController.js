const photoService = require('../services/photoService');

module.exports = {
  list: async (req, res) =>
    res.json(await photoService.list(req.user, req.valid.params.id, req.valid.query)),
  uploadDrafts: async (req, res) =>
    res.status(201).json({
      data: await photoService.uploadDrafts(req.user, req.valid.params.id, req.files, req.valid.body.photoIds),
    }),
  setSelection: async (req, res) =>
    res.json({ data: await photoService.setSelection(req.user, req.valid.params.id, req.valid.body) }),
  uploadFinal: async (req, res) =>
    res.json({ data: await photoService.uploadFinal(req.user, req.valid.params.id, req.file) }),
  setRevision: async (req, res) =>
    res.json({ data: await photoService.setRevision(req.user, req.valid.params.id, req.valid.body) }),
  download: async (req, res) =>
    res.json({ data: await photoService.download(req.user, req.valid.params.id, req.valid.query.type) }),
  remove: async (req, res) => {
    await photoService.remove(req.user, req.valid.params.id);
    res.json({ data: { message: 'Đã xóa ảnh' } });
  },
};
