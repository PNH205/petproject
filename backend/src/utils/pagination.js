async function paginate(Model, filter, { page, limit }, sort = { createdAt: -1, _id: -1 }) {
  const [data, total] = await Promise.all([
    Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Model.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total } };
}

module.exports = { paginate };
