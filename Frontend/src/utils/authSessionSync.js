const CHANNEL_NAME = 'mitis-auth-session';
const STORAGE_KEY = 'mitis-auth-session-change';
let channel;

function getChannel() {
  if (typeof BroadcastChannel !== 'function') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function announceAuthSessionChange() {
  const authChannel = getChannel();
  if (authChannel) {
    authChannel.postMessage({ type: 'session-changed' });
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch (error) {
    console.error('No se pudo notificar el cambio de sesión a otras pestañas.', error);
  }
}

export function subscribeToAuthSessionChanges(onChange) {
  const authChannel = getChannel();
  const onMessage = (event) => {
    if (event.data?.type === 'session-changed') onChange();
  };
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) onChange();
  };

  authChannel?.addEventListener('message', onMessage);
  window.addEventListener('storage', onStorage);

  return () => {
    authChannel?.removeEventListener('message', onMessage);
    window.removeEventListener('storage', onStorage);
  };
}
