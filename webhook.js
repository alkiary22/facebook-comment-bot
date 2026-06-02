import { config } from './config.js';
import { generateReply } from './reply.js';
import { postReply, hasReplied, markReplied } from './store.js';

/**
 * Facebook webhook verification (GET).
 * Sends hub.mode=subscribe, hub.verify_token, hub.challenge
 * We must echo the challenge back if the token matches.
 */
export function verifyWebhook(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === config.verifyToken) {
    console.log('✅ Webhook verified by Facebook');
    return res.status(200).send(challenge);
  }

  console.warn(`❌ Webhook verification failed (mode=${mode})`);
  return res.sendStatus(403);
}

/**
 * Webhook event handler (POST).
 * Always returns 200 quickly so Facebook doesn't retry.
 */
export async function handleWebhook(req, res) {
  // Acknowledge immediately
  res.sendStatus(200);

  try {
    const body = req.body;
    if (!body || !Array.isArray(body.entry)) {
      console.warn('Unexpected webhook payload shape');
      return;
    }

    for (const entry of body.entry) {
      const changes = entry.changes || [];
      for (const change of changes) {
        // We're only interested in feed/comment events
        if (change.field !== 'feed' || change.value?.item !== 'comment') continue;

        const value = change.value;
        const commentId = value.comment_id;
        const message = (value.message || '').trim();
        const from = value.from || {};
        const fromId = from.id;
        const fromName = from.name || 'friend';
        const verb = value.verb; // "add" or "edited"
        const postId = value.post_id;

        // Skip if no usable content
        if (!commentId || !message) continue;

        // Skip edits (we only reply once to the original)
        if (verb && verb !== 'add') {
          console.log(`⏭  Skipping ${verb} on comment ${commentId}`);
          continue;
        }

        // Skip our own page's comments
        if (!config.replyToOwnComments && fromId === config.pageId) {
          console.log(`⏭  Skipping own page comment ${commentId}`);
          continue;
        }

        // Skip if we already replied
        if (await hasReplied(commentId)) {
          console.log(`⏭  Already replied to comment ${commentId}`);
          continue;
        }

        console.log(`💬 New comment from ${fromName} (id=${commentId}): "${message}"`);

        // Generate and post reply
        const replyText = await generateReply({ message, fromName, postId, fromId });
        if (!replyText) {
          console.warn(`⚠️  Empty reply generated for ${commentId}, skipping`);
          continue;
        }

        const posted = await postReply(commentId, replyText);
        if (posted) {
          await markReplied(commentId);
          console.log(`✅ Replied to ${fromName}: "${replyText}"`);
        }
      }
    }
  } catch (err) {
    // We already returned 200, just log the error
    console.error('❌ Error processing webhook:', err.response?.data || err.message || err);
  }
}
