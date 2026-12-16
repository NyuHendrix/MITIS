import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';

const { ask, transcribe } = vi.hoisted(() => ({ ask: vi.fn(), transcribe: vi.fn() }));
vi.mock('../../api/voiceAssistant.api.js', () => ({ voiceAssistantApi: { ask, transcribe } }));
vi.mock('../../components/SignalOrb.jsx', () => ({ default: () => <span aria-hidden="true" /> }));

import VoiceAssistant from '../../components/VoiceAssistant.jsx';

const originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
const originalMediaRecorder = window.MediaRecorder;
let getUserMedia;

class FakeMediaRecorder {
  static isTypeSupported = vi.fn(() => true);

  constructor(stream, options = {}) {
    this.stream = stream;
    this.mimeType = options.mimeType || 'audio/webm';
    this.state = 'inactive';
    FakeMediaRecorder.lastInstance = this;
  }

  start() {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['audio-grabado'], { type: this.mimeType }) });
    this.onstop?.();
  }
}

function mockMicrofono() {
  getUserMedia = vi.fn().mockResolvedValue({
    getTracks: () => [{ stop: vi.fn() }],
  });
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
  window.MediaRecorder = FakeMediaRecorder;
}

describe('VoiceAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ask.mockResolvedValue({ respuesta: 'Todo está en orden.' });
    transcribe.mockResolvedValue({ texto: 'Hola desde el micrófono' });
    mockMicrofono();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: { cancel: vi.fn(), speak: vi.fn() },
    });
    globalThis.SpeechSynthesisUtterance = class SpeechSynthesisUtterance {
      constructor(text) { this.text = text; }
    };
  });

  afterAll(() => {
    if (originalMediaDevices) Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices);
    else delete navigator.mediaDevices;
    window.MediaRecorder = originalMediaRecorder;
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

  test('graba con MediaRecorder, transcribe el audio y envía la consulta', async () => {
    const user = userEvent.setup();
    render(<VoiceAssistant />);

    await user.click(screen.getByRole('button', { name: 'Abrir asistente de voz' }));
    await user.click(screen.getByRole('button', { name: 'Hablar' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Detener grabación' })).toBeInTheDocument());
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(screen.getByText('Grabando…')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Detener grabación' }));

    await waitFor(() => expect(transcribe).toHaveBeenCalledTimes(1));
    expect(transcribe.mock.calls[0][0]).toBeInstanceOf(Blob);
    await waitFor(() => expect(ask).toHaveBeenCalledWith('Hola desde el micrófono', []));
    expect(await screen.findByText('Todo está en orden.')).toBeInTheDocument();
  });

  test('explica cuando el permiso del micrófono fue denegado', async () => {
    getUserMedia.mockRejectedValueOnce(Object.assign(new Error('denegado'), { name: 'NotAllowedError' }));
    const user = userEvent.setup();
    render(<VoiceAssistant />);

    await user.click(screen.getByRole('button', { name: 'Abrir asistente de voz' }));
    await user.click(screen.getByRole('button', { name: 'Hablar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Permiso de micrófono denegado');
    expect(transcribe).not.toHaveBeenCalled();
  });
});
