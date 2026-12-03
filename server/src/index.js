import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { connectDB } from './db.js';
import routes from './routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('tiny'));
app.use('/api/intake', rateLimit({ windowMs: 60000, max: 60 }));
app.use('/api/evaluate', rateLimit({ windowMs: 60000, max: 60 }));

app.use('/api', routes);

const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

const port = process.env.PORT || 4000;
connectDB().then(async () => {
  if (process.env.SEED_ON_START === 'true') {
    const { seed } = await import('./seed.js');
    await seed();
  }
  app.listen(port, () => console.log(`[server] listening on :${port}`));
});
