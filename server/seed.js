const { seedAll } = require('./db');
seedAll(true);
console.log('Database re-seeded from data/seed-data.js + data/verified-updates.js');
