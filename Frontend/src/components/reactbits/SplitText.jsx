import { useEffect, useRef } from 'react';

export default function SplitText({
  text,
  className = '',
  tag: Tag = 'h1',
  delay = 35,
  duration = 0.55
}) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const parts = [...text];
    ref.current.replaceChildren();
    parts.forEach((part, index) => {
      const span = document.createElement('span');
      span.textContent = part === ' ' ? '\u00a0' : part;
      span.style.display = 'inline-block';
      span.style.opacity = '0';
      span.style.transform = 'translateY(18px)';
      span.style.transition = `opacity ${duration}s ease ${index * delay / 1000}s, transform ${duration}s ease ${index * delay / 1000}s`;
      ref.current.appendChild(span);
      requestAnimationFrame(() => {
        span.style.opacity = '1';
        span.style.transform = 'translateY(0)';
      });
    });
  }, [text, delay, duration]);
  return <Tag ref={ref} className={className}>{text}</Tag>;
}
