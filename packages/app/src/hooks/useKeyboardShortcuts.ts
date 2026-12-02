import { useEffect } from 'react';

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

      switch (event.key) {
        case 'F7':
          event.preventDefault();
          if (event.shiftKey) onStepBack();
          else onStep();
          break;
        case 'F8':
          event.preventDefault();
          if (event.shiftKey) onStepForward();
          else onStepMulti();
          break;
        case 'F4':
          event.preventDefault();
          onRun();
          break;
        case 'F5':
          event.preventDefault();
          onStop();
          break;
        case 'Escape':
          if (running) {
            event.preventDefault();
            onStop();
          }
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, onRun, onStep, onStepBack, onStepForward, onStepMulti, onStop, running]);
}
