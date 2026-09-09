import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import IafEignungscheck from './IafEignungscheck';

export default function IafCheckModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      let target = e.target as HTMLElement | null;
      while (target && target.tagName !== 'A' && !target.hasAttribute('data-iaf-check-trigger')) {
        target = target.parentElement;
      }

      if (target) {
        const href = target.getAttribute('href');
        const isIafTrigger =
          target.hasAttribute('data-iaf-check-trigger') ||
          href === '#iaf-check' ||
          href === '#eignungscheck' ||
          href?.endsWith('#iaf-check') ||
          href?.endsWith('#eignungscheck');

        if (isIafTrigger) {
          e.preventDefault();
          setIsOpen(true);
        }
      }
    };

    document.addEventListener('click', handleGlobalClick);

    // Register global window helper
    (window as any).openIafCheckModal = () => setIsOpen(true);
    (window as any).closeIafCheckModal = () => setIsOpen(false);

    // Check hash on load
    if (
      typeof window !== 'undefined' &&
      (window.location.hash === '#iaf-check' || window.location.hash === '#eignungscheck')
    ) {
      setIsOpen(true);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('click', handleGlobalClick);
      document.removeEventListener('keydown', handleKeyDown);
      try {
        delete (window as any).openIafCheckModal;
        delete (window as any).closeIafCheckModal;
      } catch (err) {
        // Fallback
      }
    };
  }, []);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-navy/75 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', duration: 0.3 }}
            className="relative z-10 w-full max-w-4xl my-auto max-h-[96vh] sm:max-h-[92vh] overflow-y-auto rounded-2xl sm:rounded-3xl shadow-2xl"
          >
            <IafEignungscheck isModal={true} onClose={() => setIsOpen(false)} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
