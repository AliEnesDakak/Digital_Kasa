import { useRef, useEffect } from 'react';

/**
 * Custom hook to enable touch, pointer, and mouse drag-to-scroll
 * on scrollable containers (horizontal, vertical, or both).
 * Prevents child click actions if an actual drag occurred.
 * Does not block inputs, selects, or textareas.
 *
 * @param {Object} options
 * @param {'horizontal' | 'vertical' | 'both'} options.direction - Scroll direction
 * @returns {import('react').RefObject}
 */
export function useDragScroll({ direction = 'horizontal' } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let startY = 0;
    let scrollLeft = 0;
    let scrollTop = 0;
    let hasDragged = false;
    const threshold = 6; // px to distinguish click/tap from drag

    const onPointerDown = (e) => {
      // Allow inputs, selects, and textareas to receive focus without dragging
      if (['INPUT', 'SELECT', 'TEXTAREA', 'LABEL'].includes(e.target.tagName)) {
        return;
      }
      // Only drag on primary pointer button (left mouse click / touch)
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      isDown = true;
      hasDragged = false;
      startX = e.pageX;
      startY = e.pageY;
      scrollLeft = el.scrollLeft;
      scrollTop = el.scrollTop;
    };

    const onPointerMove = (e) => {
      if (!isDown) return;

      const dx = e.pageX - startX;
      const dy = e.pageY - startY;

      if (!hasDragged && (Math.abs(dx) > threshold || Math.abs(dy) > threshold)) {
        hasDragged = true;
        el.style.userSelect = 'none';
        el.style.webkitUserSelect = 'none';
        if (direction === 'horizontal') {
          el.style.cursor = 'grabbing';
        }
      }

      if (hasDragged) {
        if (direction === 'horizontal' || direction === 'both') {
          el.scrollLeft = scrollLeft - dx;
        }
        if (direction === 'vertical' || direction === 'both') {
          el.scrollTop = scrollTop - dy;
        }
      }
    };

    const onPointerUp = () => {
      if (!isDown) return;
      isDown = false;
      el.style.userSelect = '';
      el.style.webkitUserSelect = '';
      if (direction === 'horizontal') {
        el.style.cursor = '';
      }
      // Keep hasDragged true for a tiny tick so onClickCapture suppresses the click
      setTimeout(() => {
        hasDragged = false;
      }, 50);
    };

    const onClickCapture = (e) => {
      if (hasDragged) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('click', onClickCapture, true);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('click', onClickCapture, true);
    };
  }, [direction]);

  return ref;
}

export default useDragScroll;
