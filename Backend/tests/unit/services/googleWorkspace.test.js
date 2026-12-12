process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-google-workspace-jwt-secret';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test';

const mockOAuth2Client = {
  setCredentials: jest.fn(),
  on: jest.fn(),
};
const mockAppend = jest.fn();
const mockSend = jest.fn();

jest.mock('googleapis', () => ({
  google: {
    auth: {
      OAuth2: jest.fn(() => mockOAuth2Client),
    },
    sheets: jest.fn(() => ({ spreadsheets: { values: { append: mockAppend } } })),
    gmail: jest.fn(() => ({ users: { messages: { send: mockSend } } })),
  },
}));

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const { encryptToken } = require('../../../src/services/google/googleTokens.service');
const {
  appendSpreadsheetRows,
  sendGmailMessage,
} = require('../../../src/services/google/googleWorkspace.service');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';

describe('Google Workspace automation service', () => {
  beforeEach(() => {
    env.tokenEncryptionKey = 'b'.repeat(64);
    env.googleClientId = 'google-client-id';
    env.googleClientSecret = 'google-client-secret';
    env.googleWorkspaceRedirectUri = 'http://localhost/callback';
    db.query.mockReset();
    mockOAuth2Client.setCredentials.mockReset();
    mockOAuth2Client.on.mockReset();
    mockAppend.mockReset();
    mockSend.mockReset();
    db.query.mockResolvedValue({
      rows: [{
        refresh_token_encrypted: encryptToken('refresh-secret', userId),
        access_token_encrypted: encryptToken('access-secret', userId),
        access_token_expires_at: new Date('2030-01-01T00:00:00Z'),
      }],
    });
  });

  test('appends rows to the user spreadsheet through the authenticated client', async () => {
    mockAppend.mockResolvedValue({ data: { updates: { updatedRows: 2 } } });

    await expect(appendSpreadsheetRows({
      userId,
      spreadsheetId: 'spreadsheet_12345',
      range: 'Movimientos!A:D',
      values: [['Fecha', 'Descripción', 120]],
    })).resolves.toEqual({ updatedRows: 2 });

    expect(mockOAuth2Client.setCredentials).toHaveBeenCalledWith({
      refresh_token: 'refresh-secret',
      access_token: 'access-secret',
      expiry_date: new Date('2030-01-01T00:00:00Z').getTime(),
    });
    expect(mockAppend).toHaveBeenCalledWith(expect.objectContaining({
      spreadsheetId: 'spreadsheet_12345',
      range: 'Movimientos!A:D',
      requestBody: { values: [['Fecha', 'Descripción', 120]] },
    }));
  });

  test('sends a Gmail message encoded as base64url and registers token refresh persistence', async () => {
    mockSend.mockImplementation(async ({ requestBody }) => {
      const raw = requestBody.raw.replace(/-/g, '+').replace(/_/g, '/');
      const message = Buffer.from(raw, 'base64').toString('utf8');
      expect(message).toContain('To: pagos@example.com');
      expect(message).toContain('Subject: =?UTF-8?B?');
      expect(message).toContain(Buffer.from('Recordatorio de pago', 'utf8').toString('base64'));
      return { data: { id: 'message-id', threadId: 'thread-id' } };
    });

    await expect(sendGmailMessage({
      userId,
      to: 'pagos@example.com',
      subject: 'Vencimiento de pago',
      text: 'Recordatorio de pago',
    })).resolves.toEqual({ id: 'message-id', threadId: 'thread-id' });

    expect(mockOAuth2Client.on).toHaveBeenCalledWith('tokens', expect.any(Function));
    const persistTokens = mockOAuth2Client.on.mock.calls[0][1];
    await persistTokens({ access_token: 'renewed-access-secret', expiry_date: 1893456000000 });
    expect(db.query.mock.calls[2][1][2]).not.toBe('renewed-access-secret');
    expect(db.query.mock.calls[2][1][3]).toEqual(new Date(1893456000000));
  });

  test('rejects automation when the account has not linked Google', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await expect(appendSpreadsheetRows({
      userId,
      spreadsheetId: 'spreadsheet_12345',
      range: 'Movimientos!A:D',
      values: [['Fecha']],
    })).rejects.toMatchObject({ code: 'GOOGLE_ACCOUNT_NOT_CONNECTED', status: 409 });
    expect(mockAppend).not.toHaveBeenCalled();
  });
});
