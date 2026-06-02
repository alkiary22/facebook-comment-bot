import 'dotenv/config';

function required(name, value) {
  if (!value || value === 'replace_me_with_a_random_string') {
    console.warn(`⚠️  ${name} is not set. Some features may not work.`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 3000,

  verifyToken: required('VERIFY_TOKEN', process.env.VERIFY_TOKEN),

  pageId: required('PAGE_ID', process.env.PAGE_ID),
  pageAccessToken: required('PAGE_ACCESS_TOKEN', process.env.PAGE_ACCESS_TOKEN),

  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  botPersonality:
    process.env.BOT_PERSONALITY ||
    'You are a friendly, upbeat social media manager. Reply in English, warmly and concisely (1-2 sentences).',

  replyToOwnComments: (process.env.REPLY_TO_OWN_COMMENTS || 'false').toLowerCase() === 'true',
};
