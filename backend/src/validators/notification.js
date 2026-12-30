const { z } = require('zod');
const { pageFields, flag } = require('./common');

module.exports = {
  listNotifications: z.object({ ...pageFields, unread: flag.default(false) }),
};
