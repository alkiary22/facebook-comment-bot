import 'dotenv/config';
import express from 'express';
import { verifyWebhook, handleWebhook } from './src/webhook.js';
import { config } from './src/config.js';

const app = express();

// Capture raw body for potential signature verification (not strictly required for Page webhooks)
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);

// Health check
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'facebook-comment-bot',
    aiEnabled: !!config.openaiApiKey,
    pageId: config.pageId,
    uptime: process.uptime(),
  });
});

// Facebook webhook endpoints
app.get('/webhook', verifyWebhook);
app.post('/webhook', handleWebhook);

// Catch-all error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'internal_error' });
});

const port = config.port;
app.listen(port, () => {
  console.log(`\n🤖 Facebook comment bot is running`);
  console.log(`   URL:          http://localhost:${port}`);
  console.log(`   Webhook URL:  http://localhost:${port}/webhook`);
  console.log(`   AI replies:   ${config.openaiApiKey ? '✅ enabled (OpenAI)' : '❌ disabled (using templates)'}`);
  console.log(`   Page ID:      ${config.pageId || '⚠️  not set'}\n`);
});
