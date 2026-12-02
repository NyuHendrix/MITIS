/**
 * @module src/components/landing/DetailDialog
 * @responsibility Diálogo de detalle breve accesible con foco atrapado.
 */
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export default function DetailDialog({ open, item, onClose }) {
  const panel = useRef(null);
  const previous = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    previous.current = document.activeElement;
    const firstFocusable = panel.current?.querySelector('button, [href], input, select, textarea');
    (firstFocusable || panel.current)?.focus();

    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab') {
        const focusables = panel.current?.querySelectorAll('button, [href], input, select, textarea');
        if (!focusables?.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open || !item) return null;

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        className="modal detail-dialog glass"
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        tabIndex="-1"
        ref={panel}
      >
        <button type="button" className="detail-dialog__close" aria-label="Cerrar" onClick={onClose}>
          <X size={20} />
        </button>
        <img src={item.image} alt={`${item.title} - ${item.category}`} className="detail-dialog__image" />
        <div className="detail-dialog__meta">
          <span>{item.category}</span>
          <span>·</span>
          <span>{item.level}</span>
          <span>·</span>
          <span>{item.duration}</span>
        </div>
        <h2>{item.title}</h2>
        <p>{item.description}</p>
        <ul className="detail-dialog__features">
          {item.features.map((feature) => <li key={feature}>{feature}</li>)}
        </ul>
        <div className="detail-dialog__actions">
          <Link className="btn btn--primary" to={`/detalle/${item.slug}`} onClick={onClose}>Ver ficha completa</Link>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cerrar</button>
        </div>
      </section>
    </div>
  );
}
