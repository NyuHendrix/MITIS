/**
 * @module src/utils/sessionStorage
 * @responsibility Persistencia mínima del perfil de usuario en sessionStorage.
 *   El token ya NO se almacena aquí; la sesión opaca viaja en cookie HttpOnly.
 * @requirements RF-02, RNF-01, seguridad-authentication
 */
const KEY_USER = 'mitis.user';

function safeParse(v) { try { return JSON.parse(v); } catch { return null; } }

export const session = {
  getUser: () => safeParse(sessionStorage.getItem(KEY_USER)),
  setUser: (u) => sessionStorage.setItem(KEY_USER, JSON.stringify(u)),
  clear: () => { sessionStorage.removeItem(KEY_USER); }
};