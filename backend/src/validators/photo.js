const { z } = require('zod');
const { pageFields, flag } = require('./common');

module.exports = {
  listPhotos: z.object({
    ...pageFields,
    limit: z.coerce.number().int().min(1).max(100).default(30),
    selected: flag.optional(),
  }),
};
