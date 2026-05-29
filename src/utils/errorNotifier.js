const https = require('https');

function sendTelegramMessage(token, chatId, text) {
  if (!token || !chatId) return Promise.resolve();
  const url = `https://api.telegram.org/bot${token}/sendMessage?chat_id=${chatId}&text=${encodeURIComponent(text)}`;
  return new Promise((resolve) => {
    try {
      https.get(url, (res) => {
        // consume response to avoid memory leaks
        res.on('data', () => {});
        res.on('end', () => resolve());
      }).on('error', (e) => {
        console.error('Telegram send error:', e);
        resolve();
      });
    } catch (e) {
      console.error('Telegram request failed:', e);
      resolve();
    }
  });
}

/**
 * Log the error to console and send a message to Telegram (non-blocking).
 * @param {Error|any} err - The error object or value caught in catch
 * @param {Object} [meta] - Optional metadata to include in the message
 * @returns {Promise<void>} resolves when Telegram send completes (or immediately if not configured)
 */
function notifyError(err, meta = {}) {
  try {
    const timestamp = new Date().toISOString();
    const messageLines = [];
    messageLines.push(`Time: ${timestamp}`);
    messageLines.push(`Error: ${err && err.message ? err.message : String(err)}`);
    if (err && err.stack) messageLines.push(`Stack:\n${err.stack}`);
    if (meta && Object.keys(meta).length) messageLines.push(`Meta: ${JSON.stringify(meta)}`);
    const message = messageLines.join('\n\n');

    // Console immediate logging
    console.error(message);

    // Send to Telegram if configured via env
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    return sendTelegramMessage(token, chatId, message);
  } catch (e) {
    console.error('notifyError failed:', e);
    return Promise.resolve();
  }
}

module.exports = { notifyError };
