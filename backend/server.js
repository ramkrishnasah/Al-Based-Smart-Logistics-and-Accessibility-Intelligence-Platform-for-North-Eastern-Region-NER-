require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const apiRoutes = require('./routes/api');
const { initStore, getDbStatus } = require('./data/store');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
if (!process.env.VERCEL) {
  app.use(morgan('dev'));
}

app.use('/api', apiRoutes);

// Serve built frontend on unified hosts (e.g., Render Web Service)
if (!process.env.VERCEL) {
  const distDir = path.join(__dirname, '..', 'frontend', 'dist');
  const indexHtml = path.join(distDir, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(indexHtml);
    });
  }
}

app.use((err, _req, res, _next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

async function start() {
  await initStore();
  const db = getDbStatus();
  app.listen(PORT, () => {
    console.log(`NER Logistics Backend running on http://localhost:${PORT} (DB: ${db.provider}${db.connected ? ` / ${db.dbName}` : ''})`);
  });
}

if (require.main === module) {
  start();
}

module.exports = app;
