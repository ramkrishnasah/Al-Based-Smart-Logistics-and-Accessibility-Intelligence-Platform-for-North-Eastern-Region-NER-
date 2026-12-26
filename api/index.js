const app = require('../backend/server');
const { ensureStoreReady, flushPendingSync } = require('../backend/data/store');

module.exports = async (req, res) => {
  try {
    await ensureStoreReady();
  } catch (err) {
    console.error('[Vercel API] Store init error:', err.message);
  }

  // Ensure any MongoDB Atlas write completes before the serverless response finishes
  const origEnd = res.end.bind(res);
  let ended = false;
  res.end = (...args) => {
    if (ended) return res;
    ended = true;
    flushPendingSync()
      .catch(() => {})
      .finally(() => {
        origEnd(...args);
      });
    return res;
  };

  return app(req, res);
};
