import { useEffect, useRef } from 'react';

export default function Magnet({
  children,
  className = '',
  padding = 50,
  strength = 5,
  disabled = false
}) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = (event) => {
      const rect = element.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(dx, dy);
      if (distance > rect.width / 2 + padding) {
        element.style.transform = 'translate3d(0, 0, 0)';
        return;
      }
      element.style.transform = `translate3d(${dx / strength}px, ${dy / strength}px, 0)`;
    };
    const reset = () => { element.style.transform = 'translate3d(0, 0, 0)'; };
    window.addEventListener('pointermove', move, { passive: true });
    element.addEventListener('pointerleave', reset);
    return () => {
      window.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', reset);
    };
  }, [disabled, padding, strength]);
  return <span ref={ref} className={className} style={{ display: 'inline-block', transition: 'transform 260ms cubic-bezier(.22,1,.36,1)' }}>{children}</span>;
}
