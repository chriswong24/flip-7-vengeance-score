import { useEffect, useRef } from 'react';

// A modal that is open for as long as it is rendered. Esc and a tap outside call onClose.
export default function Dialog({ onClose, children, ...props }) {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={e => e.target === ref.current && onClose()} {...props}>
      {children}
    </dialog>
  );
}
