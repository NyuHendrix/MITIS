import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render, waitFor } from '@testing-library/react';

const turnstileEnv = vi.hoisted(() => ({ siteKey: '' }));

vi.mock('../../config/env.js', () => ({
  default: {
    get turnstileSiteKey() {
      return turnstileEnv.siteKey;
    }
  }
}));

import TurnstileWidget from '../../components/auth/TurnstileWidget.jsx';

const SCRIPT_ID = 'cf-turnstile-script';

describe('TurnstileWidget', () => {
  beforeEach(() => {
    turnstileEnv.siteKey = '';
    delete window.turnstile;
    document.getElementById(SCRIPT_ID)?.remove();
  });

  afterEach(() => {
    cleanup();
    delete window.turnstile;
    document.getElementById(SCRIPT_ID)?.remove();
  });

  test('renders nothing and reports an empty token when no site key is configured', async () => {
    const onToken = vi.fn();

    const { container } = render(<TurnstileWidget onToken={onToken} onError={vi.fn()} />);

    await waitFor(() => expect(onToken).toHaveBeenCalledWith(''));
    expect(container.querySelector('.auth-turnstile')).toBeNull();
  });

  test('renders the explicit widget and forwards the solved token', async () => {
    turnstileEnv.siteKey = 'site-key-test';
    const renderMock = vi.fn(() => 'widget-1');
    const removeMock = vi.fn();
    window.turnstile = { render: renderMock, remove: removeMock };
    const onToken = vi.fn();

    const { container, unmount } = render(
      <TurnstileWidget action="register" onToken={onToken} onError={vi.fn()} />
    );

    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(1));
    expect(container.querySelector('.auth-turnstile')).not.toBeNull();
    const [, options] = renderMock.mock.calls[0];
    expect(options).toMatchObject({ sitekey: 'site-key-test', action: 'register', language: 'es' });

    act(() => { options.callback('cf-token-123'); });
    expect(onToken).toHaveBeenCalledWith('cf-token-123');

    unmount();
    expect(removeMock).toHaveBeenCalledWith('widget-1');
  });

  test('clears the token on expiry and reports challenge errors', async () => {
    turnstileEnv.siteKey = 'site-key-test';
    const renderMock = vi.fn(() => 'widget-2');
    window.turnstile = { render: renderMock, remove: vi.fn() };
    const onToken = vi.fn();
    const onError = vi.fn();

    render(<TurnstileWidget onToken={onToken} onError={onError} />);

    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(1));
    const [, options] = renderMock.mock.calls[0];

    act(() => { options.callback('token-ok'); });
    expect(onToken).toHaveBeenLastCalledWith('token-ok');

    act(() => { options['expired-callback'](); });
    expect(onToken).toHaveBeenLastCalledWith('');

    act(() => { options['timeout-callback'](); });
    expect(onToken).toHaveBeenLastCalledWith('');

    let handled;
    act(() => { handled = options['error-callback'](); });
    expect(handled).toBe(true);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onToken).toHaveBeenLastCalledWith('');
  });

  test('notifies the caller when the Cloudflare script cannot load', async () => {
    turnstileEnv.siteKey = 'site-key-test';
    const onError = vi.fn();

    render(<TurnstileWidget onToken={vi.fn()} onError={onError} />);

    await waitFor(() => expect(document.getElementById(SCRIPT_ID)).not.toBeNull());
    const script = document.getElementById(SCRIPT_ID);
    expect(script.src).toContain('challenges.cloudflare.com/turnstile/v0/api.js');
    expect(script.src).toContain('render=explicit');

    act(() => { script.dispatchEvent(new Event('error')); });

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
  });
});
