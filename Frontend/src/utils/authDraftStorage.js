const AUTH_DRAFT_PREFIX = 'mitis-auth-draft:';

export function readAuthDraft(name) {
  try {
    const stored = window.localStorage.getItem(`${AUTH_DRAFT_PREFIX}${name}`);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function writeAuthDraft(name, draft) {
  try {
    window.localStorage.setItem(`${AUTH_DRAFT_PREFIX}${name}`, JSON.stringify(draft));
  } catch {
    // Keep authentication usable when browser storage is unavailable.
  }
}

export function clearAuthDraft(name) {
  try {
    window.localStorage.removeItem(`${AUTH_DRAFT_PREFIX}${name}`);
  } catch {
    // The draft is optional; successful authentication must not depend on storage.
  }
}
