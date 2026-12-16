import { describe, expect, test } from 'vitest';
import { buildCspDirectives, createCspPlugin, serializeCsp } from '../../../build/csp.js';

describe('Politica CSP del build', () => {
  test('permite solo los origenes de API configurados y Turnstile', () => {
    const directives = buildCspDirectives({
      apiUrl: 'https://api.mitis.example/api/v1',
      paymentsApiUrl: 'https://api.mitis.example/api',
      supabaseUrl: 'https://abcd.supabase.co',
    });

    expect(directives['default-src']).toEqual(["'self'"]);
    expect(directives['script-src']).toEqual([
      "'self'",
      'https://challenges.cloudflare.com',
      'https://*.paypal.com',
    ]);
    expect(directives['connect-src']).toEqual(expect.arrayContaining([
      "'self'",
      'https://api.mitis.example',
      'https://challenges.cloudflare.com',
      'https://abcd.supabase.co',
      'wss://abcd.supabase.co',
    ]));
    expect(directives['connect-src']).not.toContain('https://*.supabase.co');
    expect(directives['img-src']).toEqual(expect.arrayContaining([
      "'self'",
      'data:',
      'blob:',
      'https://abcd.supabase.co',
    ]));
    expect(directives['media-src']).toEqual(["'self'", 'data:', 'blob:']);
    expect(directives['object-src']).toEqual(["'none'"]);
    expect(directives['frame-src']).toEqual(['https://challenges.cloudflare.com', 'https://*.paypal.com']);
  });

  test('usa reservas seguras cuando faltan variables de entorno', () => {
    const directives = buildCspDirectives({});

    expect(directives['connect-src']).toEqual(expect.arrayContaining([
      'http://localhost:3000',
      'https://*.supabase.co',
      'wss://*.supabase.co',
    ]));
    expect(directives['img-src']).toContain('https://*.supabase.co');
  });

  test('ignora URLs invalidas sin romper la politica', () => {
    const directives = buildCspDirectives({ apiUrl: 'no-es-url', supabaseUrl: 'tampoco' });

    expect(directives['connect-src']).toContain('http://localhost:3000');
    expect(directives['connect-src']).toContain('https://*.supabase.co');
  });

  test('serializa las directivas en el formato de la cabecera CSP', () => {
    const content = serializeCsp({ 'default-src': ["'self'"], 'object-src': ["'none'"] });
    expect(content).toBe("default-src 'self'; object-src 'none'");
  });

  test('el plugin inyecta la meta solo en el HTML de produccion', () => {
    const plugin = createCspPlugin({
      VITE_API_URL: 'https://api.mitis.example/api/v1',
      VITE_SUPABASE_URL: 'https://abcd.supabase.co',
    });

    expect(plugin.apply).toBe('build');
    const html = '<html><head><title>MITIS</title></head><body></body></html>';
    const output = plugin.transformIndexHtml(html);

    expect(output).toContain('<meta http-equiv="Content-Security-Policy" content="');
    expect(output).toContain('https://api.mitis.example');
    expect(output).toContain('https://challenges.cloudflare.com');
    expect(output.indexOf('Content-Security-Policy')).toBeLessThan(output.indexOf('</head>'));
  });
});
