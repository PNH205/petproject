const NEWEST_FIRST = { createdAt: -1, _id: -1 };

async function paginate(Model, filter, { page, limit }, { sort = NEWEST_FIRST, populate = [] } = {}) {
  const [data, total] = await Promise.all([
    Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate(populate),
    Model.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total } };
}

module.exports = { paginate };
