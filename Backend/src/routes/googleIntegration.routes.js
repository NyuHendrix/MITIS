const express = require('express');
const { google } = require('googleapis');

const router = express.Router();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_WORKSPACE_REDIRECT_URI
);

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.send'
];

// 1. El usuario (ya logueado con Supabase) entra aquí para vincular sus APIs de Google
router.get('/connect', (req, res) => {
  // Pasa el userId de Supabase (idealmente validado por middleware/JWT) en state
  const { userId } = req.query;

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline', // Indispensable para recibir refresh_token
    prompt: 'consent',      // Fuerza el envío del refresh_token en la primera vinculación
    scope: SCOPES,
    state: String(userId || '')
  });

  res.redirect(authUrl);
});

// 2. Callback real que recibe el ?code=... desde Google
router.get('/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).send('Falta el código de autorización de Google.');
  }

  try {
    await oauth2Client.getToken(String(code));

    res.redirect(`${process.env.FRONTEND_URL}/configuracion/integraciones?google=connected`);
  } catch (error) {
    console.error('Error intercambiando el código OAuth:', error);
    res.redirect(`${process.env.FRONTEND_URL}/configuracion/integraciones?google=error`);
  }
});

module.exports = router;