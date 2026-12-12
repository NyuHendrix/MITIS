const express = require('express');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const verifyJWT = require('../middlewares/verifyJWT');
const {
  createGoogleOAuthClient,
} = require('../services/google/googleWorkspace.service');
const { updateGoogleTokensInDb } = require('../services/google/googleTokens.service');

const router = express.Router();

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.send',
];
const OAUTH_STATE_PURPOSE = 'google_workspace_oauth';

router.get('/connect', verifyJWT, (req, res, next) => {
  try {
    const state = jwt.sign(
      { userId: req.usuario.id, purpose: OAUTH_STATE_PURPOSE },
      env.jwtSecret,
      { algorithm: 'HS256', expiresIn: '10m' }
    );
    const authUrl = createGoogleOAuthClient().generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: SCOPES,
      state,
    });
    return res.redirect(authUrl);
  } catch (error) {
    return next(error);
  }
});

router.get('/callback', async (req, res) => {
  const failureUrl = `${env.frontendUrl}/configuracion/integraciones?google=error`;
  const { code, state, error: authorizationError } = req.query;

  if (
    authorizationError
    || typeof code !== 'string'
    || code.length > 4096
    || typeof state !== 'string'
    || state.length > 4096
  ) {
    console.error('Google OAuth no completó la autorización.', {
      code: authorizationError ? 'GOOGLE_AUTHORIZATION_DENIED' : 'GOOGLE_OAUTH_CALLBACK_INVALID',
    });
    return res.redirect(failureUrl);
  }

  try {
    const statePayload = jwt.verify(state, env.jwtSecret, { algorithms: ['HS256'] });
    if (
      typeof statePayload !== 'object'
      || statePayload.purpose !== OAUTH_STATE_PURPOSE
      || typeof statePayload.userId !== 'string'
    ) {
      return res.redirect(failureUrl);
    }

    const oauth2Client = createGoogleOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    await updateGoogleTokensInDb(statePayload.userId, tokens);
    return res.redirect(`${env.frontendUrl}/configuracion/integraciones?google=connected`);
  } catch (error) {
    console.error('Error completando la vinculación de Google Workspace.', {
      code: error.code || error.name || 'GOOGLE_OAUTH_CALLBACK_FAILED',
    });
    return res.redirect(failureUrl);
  }
});

module.exports = router;
