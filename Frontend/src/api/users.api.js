/** @module src/api/users.api @responsibility Contrato de administración de roles. @requirements RF-04 */
import httpClient from './httpClient.js';

export const usersApi = {
  list: () => httpClient.get('/admin/users').then((value) => value.data || value),
  updateRole: (id, role) => httpClient.patch(`/admin/users/${id}/role`, { role }).then((value) => value.data || value)
};
