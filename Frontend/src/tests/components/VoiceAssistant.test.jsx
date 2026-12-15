import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { ask } = vi.hoisted(() => ({ ask: vi.fn() }));
vi.mock('../../api/voiceAssistant.api.js', () => ({ voiceAssistantApi: { ask } }));
vi.mock('../../components/SignalOrb.jsx', () => ({ default: () => <span aria-hidden="true" /> }));

import VoiceAssistant from '../../components/VoiceAssistant.jsx';

describe('VoiceAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ask.mockResolvedValue({ respuesta: 'Todo está en orden.' });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: { cancel: vi.fn(), speak: vi.fn() },
    });
    globalThis.SpeechSynthesisUtterance = class SpeechSynthesisUtterance {
      constructor(text) { this.text = text; }
    };
  });

  test('envía mensajes con su historial y reproduce la respuesta', async () => {
    const user = userEvent.setup();
    render(<VoiceAssistant />);

    const trigger = screen.getByRole('button', { name: 'Abrir asistente de voz' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const input = screen.getByRole('textbox', { name: 'Mensaje para Breidy' });
    await user.type(input, '¿Cómo estás?');
    await user.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByText('Todo está en orden.')).toBeInTheDocument();
    expect(ask).toHaveBeenNthCalledWith(1, '¿Cómo estás?', []);

    await user.type(input, 'Gracias');
    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(ask).toHaveBeenNthCalledWith(2, 'Gracias', [
      { role: 'user', content: '¿Cómo estás?' },
      { role: 'assistant', content: 'Todo está en orden.' },
    ]));
    expect(window.speechSynthesis.speak).toHaveBeenCalledTimes(3);
  });

  test('al cerrar detiene la locución y actualiza el estado accesible', async () => {
    const user = userEvent.setup();
    render(<VoiceAssistant />);

    await user.click(screen.getByRole('button', { name: 'Abrir asistente de voz' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar asistente' }));

    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
    expect(screen.queryByRole('textbox', { name: 'Mensaje para Breidy' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir asistente de voz' })).toHaveAttribute('aria-expanded', 'false');
  });
});
