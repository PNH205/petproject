const statsService = require('../services/statsService');

module.exports = {
  overview: async (req, res) => res.json({ data: await statsService.overview(req.valid.query) }),
};
