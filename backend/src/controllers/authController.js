const authService = require('../services/authService');

module.exports = {
  register: async (req, res) => res.status(201).json({ data: await authService.register(req.valid.body) }),
  login: async (req, res) => res.json({ data: await authService.login(req.valid.body) }),
  me: (req, res) => res.json({ data: req.user }),
  updateMe: async (req, res) => res.json({ data: await authService.updateMe(req.user, req.valid.body) }),
  changePassword: async (req, res) => {
    await authService.changePassword(req.user.id, req.valid.body);
    res.json({ data: { message: 'Đã đổi mật khẩu' } });
  },
};
