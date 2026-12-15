import httpClient from './httpClient.js';

export const uploadsApi = {
  confirm: (payload) => httpClient.post('/ventas/importar-csv', payload).then((value) => value.data || value)
};
