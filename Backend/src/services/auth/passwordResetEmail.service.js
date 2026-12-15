const { google } = require('googleapis');
const env = require('../../config/env');

function isConfigured() {
  return Boolean(
    env.googleGmailClientId
      && env.googleGmailClientSecret
      && env.googleGmailRefreshToken
      && env.googleGmailSender
  );
}

function base64UrlEncode(value) {
  return Buffer.from(value).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function sendPasswordResetEmail({ to, resetUrl }) {
  if (!isConfigured()) {
    const error = new Error('El correo de recuperación no está configurado.');
    error.code = 'PASSWORD_RESET_EMAIL_NOT_CONFIGURED';
    throw error;
  }

  if (/[\r\n]/.test(env.googleGmailSender)) {
    const error = new Error('El remitente del correo de recuperación no es válido.');
    error.code = 'PASSWORD_RESET_EMAIL_SENDER_INVALID';
    throw error;
  }

  const auth = new google.auth.OAuth2(
    env.googleGmailClientId,
    env.googleGmailClientSecret
  );
  auth.setCredentials({ refresh_token: env.googleGmailRefreshToken });

  const text = [
    'Recibimos una solicitud para cambiar la contraseña de tu cuenta MITIS.',
    '',
    'Abre este enlace para crear una nueva contraseña (válido por 30 minutos):',
    resetUrl,
    '',
    'Si no solicitaste este cambio, puedes ignorar este correo.',
  ].join('\n');
  const mimeMessage = [
    `To: ${to}`,
    `From: ${env.googleGmailSender}`,
    'Subject: Recupera el acceso a tu cuenta MITIS',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(text, 'utf8').toString('base64'),
  ].join('\r\n');

  await google.gmail({ version: 'v1', auth }).users.messages.send({
    userId: 'me',
    requestBody: { raw: base64UrlEncode(mimeMessage) },
  });
}

async function sendEmailChangeConfirmation({ to, confirmUrl }) {
  if (!isConfigured()) {
    const error = new Error('El correo de confirmación no está configurado.');
    error.code = 'EMAIL_CHANGE_EMAIL_NOT_CONFIGURED';
    throw error;
  }

  if (/[\r\n]/.test(env.googleGmailSender)) {
    const error = new Error('El remitente del correo de confirmación no es válido.');
    error.code = 'EMAIL_CHANGE_EMAIL_SENDER_INVALID';
    throw error;
  }

  const auth = new google.auth.OAuth2(
    env.googleGmailClientId,
    env.googleGmailClientSecret
  );
  auth.setCredentials({ refresh_token: env.googleGmailRefreshToken });

  const text = [
    'Recibimos una solicitud para cambiar el correo de tu cuenta MITIS.',
    '',
    'Confirma el nuevo correo abriendo este enlace (válido por 30 minutos):',
    confirmUrl,
    '',
    'Si no solicitaste este cambio, puedes ignorar este correo.',
  ].join('\n');
  const mimeMessage = [
    `To: ${to}`,
    `From: ${env.googleGmailSender}`,
    'Subject: Confirma tu nuevo correo de MITIS',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(text, 'utf8').toString('base64'),
  ].join('\r\n');

  await google.gmail({ version: 'v1', auth }).users.messages.send({
    userId: 'me',
    requestBody: { raw: base64UrlEncode(mimeMessage) },
  });
}

module.exports = {
  isConfigured,
  sendPasswordResetEmail,
  sendEmailChangeConfirmation,
};
