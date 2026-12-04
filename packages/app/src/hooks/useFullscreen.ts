import { useCallback, useEffect, useState } from 'react';

export function useFullscreen() {
  const [supported] = useState(
    () => typeof document !== 'undefined' && document.fullscreenEnabled === true,
  );
  const [active, setActive] = useState(
    () => typeof document !== 'undefined' && document.fullscreenElement !== null,
  );

  useEffect(() => {
    if (!supported) return;
    const update = () => setActive(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, [supported]);

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Algunos navegadores no permiten la API aunque la expongan.
    }
  }, []);

  return { supported, active, toggle };
}
