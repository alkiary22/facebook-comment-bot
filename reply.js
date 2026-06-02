import { config } from './config.js';

/**
 * Entry point — picks AI or template path.
 */
export async function generateReply({ message, fromName, postId, fromId }) {
  if (config.openaiApiKey) {
    return await generateAIReply({ message, fromName });
  }
  return generateTemplateReply({ message, fromName });
}

// ────────────────────────────────────────────────────────────
// AI replies via OpenAI Chat Completions API
// Compatible with any OpenAI-shaped endpoint if you swap the base URL.
// ────────────────────────────────────────────────────────────
async function generateAIReply({ message, fromName }) {
  const firstName = (fromName || 'friend').split(' ')[0];

  const systemPrompt = `${config.botPersonality}

Rules:
- Reply in English only.
- Keep it short: 1–2 sentences, max ~200 characters.
- Address the commenter as "${firstName}" naturally — don't force it.
- Never use hashtags.
- Never say "as an AI" or break character.
- If the comment is a question, answer it concisely or say you'll follow up.
- If the comment is negative, respond with empathy and offer to help.
- If the comment is just emoji or "lol", reply warmly.`;

  const body = {
    model: config.openaiModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message },
    ],
    max_tokens: 80,
    temperature: 0.75,
  };

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.openaiApiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('❌ OpenAI error:', res.status, errText);
      // Fall back to a template so we don't lose the reply
      return generateTemplateReply({ message, fromName });
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text || generateTemplateReply({ message, fromName });
  } catch (err) {
    console.error('❌ OpenAI request failed:', err.message);
    return generateTemplateReply({ message, fromName });
  }
}

// ────────────────────────────────────────────────────────────
// Template replies — used when no OPENAI_API_KEY is configured
// Simple keyword detection. Safe, friendly, always English.
// ────────────────────────────────────────────────────────────
function generateTemplateReply({ message, fromName }) {
  const firstName = (fromName || 'friend').split(' ')[0];
  const text = message.toLowerCase();
  const isEmojiOnly = /^[\p{Emoji}\p{Emoji_Modifier}\p{Emoji_Component}\s]+$/u.test(
    message.trim()
  );

  // Questions
  if (text.includes('?')) {
    return `Great question, ${firstName}! We'll get back to you with details shortly. 🙌`;
  }

  // Pure emoji / short positive
  if (isEmojiOnly || text.length <= 4) {
    return `Appreciate you, ${firstName}! ❤️`;
  }

  // Positive sentiment
  if (/\b(love|great|amazing|awesome|nice|cool|beautiful|perfect|best|good job|fantastic|wonderful|incredible)\b/.test(text)) {
    return `Thanks ${firstName}! Really appreciate the love ❤️`;
  }

  // Negative / complaint
  if (/\b(bad|terrible|awful|hate|worst|disappoint|sad|angry|frustrat|poor|sucks|complain)\b/.test(text)) {
    return `Sorry to hear that, ${firstName}. Please DM us with details so we can make it right.`;
  }

  // Gratitude
  if (/\b(thanks|thank you|thx|ty)\b/.test(text)) {
    return `You're very welcome, ${firstName}! 🙏`;
  }

  // Default
  return `Thanks for stopping by, ${firstName}! 🙌`;
}
