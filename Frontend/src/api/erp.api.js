import httpClient from './httpClient.js';

export const erpApi = {
  resumen: () => httpClient.get('/erp/resumen').then((value) => value.data || value),
  modulos: {
    list: () => httpClient.get('/erp/modulos').then((value) => value.data || value),
    update: (modulo, payload) => httpClient.put(`/erp/modulos/${modulo}`, payload).then((value) => value.data || value),
  },
  crm: {
    list: () => httpClient.get('/erp/crm').then((value) => value.data || value),
    create: (payload) => httpClient.post('/erp/crm', payload).then((value) => value.data || value),
  },
  proveedores: {
    list: () => httpClient.get('/erp/proveedores').then((value) => value.data || value),
    create: (payload) => httpClient.post('/erp/proveedores', payload).then((value) => value.data || value),
  },
  empleados: {
    list: () => httpClient.get('/erp/empleados').then((value) => value.data || value),
    create: (payload) => httpClient.post('/erp/empleados', payload).then((value) => value.data || value),
  },
  proyectos: {
    list: () => httpClient.get('/erp/proyectos').then((value) => value.data || value),
    create: (payload) => httpClient.post('/erp/proyectos', payload).then((value) => value.data || value),
  },
  inventario: {
    list: () => httpClient.get('/erp/inventario').then((value) => value.data || value),
    create: (payload) => httpClient.post('/erp/inventario', payload).then((value) => value.data || value),
  },
  cron: {
    list: () => httpClient.get('/erp/cron').then((value) => value.data || value),
    update: (codigo, payload) => httpClient.put(`/erp/cron/${codigo}`, payload).then((value) => value.data || value),
    executions: () => httpClient.get('/erp/cron/ejecuciones').then((value) => value.data || value),
  },
};
