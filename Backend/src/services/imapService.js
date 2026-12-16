const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');
const env = require('../config/env');
const { validateAttachment } = require('./excelAnalyzer');

function requireImapConfig() {
  const cfg = env.imap || {};
  if (!cfg.host || !cfg.user || !cfg.password) {
    throw new Error('Faltan variables de entorno IMAP obligatorias (IMAP_HOST, IMAP_USER, IMAP_PASSWORD).');
  }
  return cfg;
}

function loadProcessedIds(stateFile) {
  if (!fs.existsSync(stateFile)) return new Set();
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return new Set(Array.isArray(raw) ? raw : []);
  } catch {
    return new Set();
  }
}

function saveProcessedIds(stateFile, set) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify([...set], null, 2), 'utf8');
}

async function fetchUnreadExcelEmails({ tempDir, stateFile, maxBytes }) {
  const cfg = requireImapConfig();
  const processed = loadProcessedIds(stateFile);
  fs.mkdirSync(tempDir, { recursive: true });

  const client = new ImapFlow({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.password },
    logger: false,
  });

  const results = [];
  await client.connect();
  const lock = await client.getMailboxLock(cfg.mailbox);

  try {
    const uids = await client.search({ seen: false }, { uid: true });
    for (const uid of uids) {
      const msg = await client.fetchOne(uid, { source: true, envelope: true }, { uid: true });
      const parsed = await simpleParser(msg.source);
      const messageKey = parsed.messageId || `uid-${uid}`;

      if (processed.has(messageKey)) continue;
      if (cfg.subjectFilter && !(parsed.subject || '').toLowerCase().includes(cfg.subjectFilter.toLowerCase())) {
        continue;
      }
      if (cfg.fromFilter && !(parsed.from?.text || '').toLowerCase().includes(cfg.fromFilter.toLowerCase())) {
        continue;
      }

      const attachments = [];
      for (const att of parsed.attachments || []) {
        try {
          const { safeName } = validateAttachment(att.filename, att.size || att.content.length, maxBytes);
          const hash = crypto.createHash('sha256').update(att.content).digest('hex').slice(0, 12);
          const destPath = path.join(tempDir, `${hash}-${safeName}`);
          fs.writeFileSync(destPath, att.content);
          attachments.push({ filePath: destPath, originalName: safeName, hash });
        } catch {
          // Ignorar adjuntos no permitidos o que excedan el tamaño
        }
      }

      if (attachments.length > 0) {
        results.push({
          uid,
          messageKey,
          subject: parsed.subject || '(Sin asunto)',
          from: parsed.from?.text || '',
          text: parsed.text || '',
          attachments,
        });
      }

      processed.add(messageKey);
    }
    saveProcessedIds(stateFile, processed);
  } finally {
    lock.release();
    await client.logout();
  }

  return results;
}

module.exports = {
  requireImapConfig,
  fetchUnreadExcelEmails,
};
