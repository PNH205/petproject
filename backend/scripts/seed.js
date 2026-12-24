const env = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const seed = require('./seed-data');

async function main() {
  const password = env.required('SEED_PASSWORD');
  if (password.length < 8) throw new Error('SEED_PASSWORD cần ít nhất 8 ký tự');
  await connectDb(env.mongoUri);
  console.log((await seed(password)).join('\n'));
  await disconnectDb();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
