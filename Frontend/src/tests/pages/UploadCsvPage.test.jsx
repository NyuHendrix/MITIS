import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { organization: 'Café Central' } })
}));
vi.mock('../../api/uploads.api.js', () => ({
  uploadsApi: { confirm }
}));

import UploadCsvPage from '../../pages/sales/UploadCsvPage.jsx';

describe('UploadCsvPage', () => {
  beforeEach(() => {
    confirm.mockReset().mockResolvedValue({ filasImportadas: 1 });
  });

  test('reads, previews, and imports mapped CSV sales', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter>
        <UploadCsvPage />
      </MemoryRouter>
    );
    const file = new File(['Producto;Cantidad;Total\nCafé;2;1250'], 'ventas.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'text', { value: async () => 'Producto;Cantidad;Total\nCafé;2;1250' });
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });

    await screen.findByText('1 filas · 3 columnas');
    expect(screen.getByText('Previsualización del archivo')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continuar al mapeo/ }));
    await user.click(screen.getByRole('button', { name: /Revisar carga/ }));
    expect(screen.getByText('Previsualización del documento a crear')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirmar e importar/ }));

    await waitFor(() => expect(confirm).toHaveBeenCalledWith({
      archivo: 'ventas.csv',
      ventas: [{ producto: 'Café', fecha: null, cantidad: 2, precio_total: 1250 }]
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Carga completada');
  });

  test('auto-maps a work order CSV and keeps quantity unassigned instead of using a status column', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter>
        <UploadCsvPage />
      </MemoryRouter>
    );
    const content = 'ID_Orden,Fecha_Ingreso,Descripcion_Trabajo,Subtotal_MXN,Total_MXN,Estatus_Operativo\nSS-1,2026-10-15,Soldadura de tubería,54900,63684,Entregado';
    const file = new File([content], 'soldaduras.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'text', { value: async () => content });
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });

    await screen.findByText('1 filas · 6 columnas');
    await user.click(screen.getByRole('button', { name: /Continuar al mapeo/ }));

    expect(screen.getByRole('combobox', { name: 'Columna Producto o servicio' })).toHaveValue('2');
    expect(screen.getByRole('combobox', { name: 'Columna Cantidad' })).toHaveValue('-1');
    expect(screen.getByRole('combobox', { name: 'Columna Total de venta' })).toHaveValue('4');
    expect(screen.getByRole('combobox', { name: 'Columna Precio unitario' })).toHaveValue('-1');
    expect(screen.getByRole('combobox', { name: 'Columna Fecha (opcional)' })).toHaveValue('1');
    await user.click(screen.getByRole('button', { name: /Revisar carga/ }));
    expect(screen.getByText('Previsualización del documento a crear')).toBeInTheDocument();
  });
});
