import { useEffect, useRef } from 'react';

interface KeyboardShortcutOptions {
  enabled: boolean;
  running: boolean;
  onStep: () => void;
  onStepMulti: () => void;
  onRun: () => void;
  onStop: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts({
  enabled,
  running,
  onStep,
  onStepMulti,
  onRun,
  onStop,
  onStepBack,
  onStepForward,
}: KeyboardShortcutOptions) {
  const latest = useRef({
    running,
    onStep,
    onStepMulti,
    onRun,
    onStop,
    onStepBack,
    onStepForward,
  });
  // Mantener siempre los callbacks/estado más recientes sin re-suscribir.
  latest.current = { running, onStep, onStepMulti, onRun, onStop, onStepBack, onStepForward };

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }

      const current = latest.current;
      switch (event.key) {
        case 'F7':
          event.preventDefault();
          if (event.shiftKey) current.onStepBack();
          else current.onStep();
          break;
        case 'F8':
          event.preventDefault();
          if (event.shiftKey) current.onStepForward();
          else current.onStepMulti();
          break;
        case 'F4':
          event.preventDefault();
          current.onRun();
          break;
        case 'F5':
          event.preventDefault();
          current.onStop();
          break;
        case 'Escape':
          if (current.running) {
            event.preventDefault();
            current.onStop();
          }
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
