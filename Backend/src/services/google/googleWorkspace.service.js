const { google } = require('googleapis');
const env = require('../../config/env');
const {
  getGoogleTokensFromDb,
  updateGoogleTokensInDb,
} = require('./googleTokens.service');

class GoogleWorkspaceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'GoogleWorkspaceError';
    this.status = status;
    this.code = code;
  }
}

function createGoogleOAuthClient() {
  if (!env.googleClientId || !env.googleClientSecret || !env.googleWorkspaceRedirectUri) {
    throw new GoogleWorkspaceError(
      503,
      'GOOGLE_WORKSPACE_NOT_CONFIGURED',
      'La integración de Google Workspace no está configurada en el servidor.'
    );
  }

  return new google.auth.OAuth2(
    env.googleClientId,
    env.googleClientSecret,
    env.googleWorkspaceRedirectUri
  );
}

async function getAuthenticatedGoogleClient(userId) {
  const tokens = await getGoogleTokensFromDb(userId);
  if (!tokens || !tokens.refresh_token) {
    throw new GoogleWorkspaceError(
      409,
      'GOOGLE_ACCOUNT_NOT_CONNECTED',
      'Vincula tu cuenta de Google Workspace antes de usar esta función.'
    );
  }

  const oauth2Client = createGoogleOAuthClient();
  oauth2Client.setCredentials(tokens);
  oauth2Client.on('tokens', (refreshedTokens) => {
    return updateGoogleTokensInDb(userId, refreshedTokens).catch((error) => {
      console.error('No se pudieron guardar los tokens renovados de Google.', {
        userId,
        code: error.code || 'GOOGLE_TOKEN_UPDATE_FAILED',
      });
    });
  });
  return oauth2Client;
}

function base64UrlEncode(value) {
  return Buffer.from(value).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function appendSpreadsheetRows({ userId, spreadsheetId, range, values }) {
  const auth = await getAuthenticatedGoogleClient(userId);
  const sheets = google.sheets({ version: 'v4', auth });
  const { data } = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values },
  });
  return data.updates;
}

async function sendGmailMessage({ userId, to, subject, text }) {
  const auth = await getAuthenticatedGoogleClient(userId);
  const encodedSubject = Buffer.from(subject, 'utf8').toString('base64');
  const encodedText = Buffer.from(text, 'utf8').toString('base64');
  const mimeMessage = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${encodedSubject}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodedText,
  ].join('\r\n');
  const { data } = await google.gmail({ version: 'v1', auth }).users.messages.send({
    userId: 'me',
    requestBody: { raw: base64UrlEncode(mimeMessage) },
  });
  return { id: data.id, threadId: data.threadId };
}

module.exports = {
  GoogleWorkspaceError,
  appendSpreadsheetRows,
  createGoogleOAuthClient,
  getAuthenticatedGoogleClient,
  sendGmailMessage,
};
