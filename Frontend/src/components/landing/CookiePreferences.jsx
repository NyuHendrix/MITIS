/**
 * @module src/components/landing/CookiePreferences
 * @responsibility Panel accesible de preferencias de cookies (demostración).
 */
import { useEffect, useRef, useState } from 'react';

const DEFAULT_PREFS = {
  necessary: true,
  analytics: false,
  marketing: false
};

export default function CookiePreferences({ open, onClose }) {
  const panel = useRef(null);
  const previous = useRef(null);
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('mitis-cookie-prefs');
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    if (!open) return undefined;
    previous.current = document.activeElement;
    panel.current?.focus();
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous.current?.focus?.();
    };
  }, [open, onClose]);

  const save = () => {
    try {
      localStorage.setItem('mitis-cookie-prefs', JSON.stringify(prefs));
    } catch {
      // storage puede estar bloqueado
    }
    onClose();
  };

  if (!open) return null;

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        className="modal land-cookies glass"
        role="dialog"
        aria-modal="true"
        aria-label="Preferencias de cookies"
        tabIndex="-1"
        ref={panel}
      >
        <h2>Preferencias de cookies</h2>
        <p className="land-cookies__lead">Puedes ajustar qué cookies permites en este dispositivo. Las necesarias no se pueden desactivar.</p>

        <div className="land-cookies__options">
          <label className="land-cookies__option">
            <input type="checkbox" checked={prefs.necessary} disabled />
            <div>
              <strong>Necesarias</strong>
              <span>Permiten que el sitio funcione correctamente.</span>
            </div>
          </label>
          <label className="land-cookies__option">
            <input
              type="checkbox"
              checked={prefs.analytics}
              onChange={(e) => setPrefs((p) => ({ ...p, analytics: e.target.checked }))}
            />
            <div>
              <strong>Analíticas</strong>
              <span>Nos ayudan a entender cómo se usa el sitio para mejorarlo.</span>
            </div>
          </label>
          <label className="land-cookies__option">
            <input
              type="checkbox"
              checked={prefs.marketing}
              onChange={(e) => setPrefs((p) => ({ ...p, marketing: e.target.checked }))}
            />
            <div>
              <strong>Marketing</strong>
              <span>Usadas para mostrar contenido relevante (no activas actualmente).</span>
            </div>
          </label>
        </div>

        <div className="land-cookies__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn--primary" onClick={save}>Guardar preferencias</button>
        </div>
      </section>
    </div>
  );
}
