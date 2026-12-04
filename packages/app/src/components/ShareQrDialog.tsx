// biome-ignore-all lint/a11y/noNoninteractiveTabindex: la URL con scroll debe ser enfocable para poder recorrerla con teclado.
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../hooks/useI18n';

interface ShareQrDialogProps {
  url: string;
  onClose: () => void;
}

export function ShareQrDialog({ url, onClose }: ShareQrDialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const canCopy = typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.writeText);

  useEffect(() => {
    let active = true;
    setSvg(null);
    setError(false);
    setCopied(false);
    void import('uqr')
      .then(({ renderSVG }) => {
        if (!active) return;
        try {
          setSvg(renderSVG(url, { ecc: 'M', border: 2, pixelSize: 4 }));
        } catch {
          setError(true);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [url]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const nodes = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Si el portapapeles falla, el enlace sigue visible en el diálogo.
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el backdrop solo cierra al hacer click fuera del diálogo.
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="settings-dialog qr-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-title"
        ref={dialogRef}
      >
        <div className="settings-head">
          <h2 id="qr-title">{t('share.qrTitle')}</h2>
          <button
            type="button"
            className="settings-close"
            ref={closeRef}
            aria-label={t('share.closeQr')}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="settings-body qr-body">
          {svg ? (
            <img
              className="qr-image"
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
              alt={t('share.qrAlt')}
            />
          ) : error ? (
            <p className="qr-error" role="alert">
              {t('share.qrTooLong')}
            </p>
          ) : (
            <p className="hint">{t('share.qrGenerating')}</p>
          )}
          <p className="hint">{t('share.qrHint')}</p>
          <section className="qr-url" tabIndex={0} aria-label={t('share.qrLink')}>
            <code>{url}</code>
          </section>
        </div>

        <div className="settings-actions">
          <button type="button" onClick={() => void copy()} disabled={!canCopy}>
            {copied ? t('share.copied') : t('share.copy')}
          </button>
          <button type="button" className="primary" onClick={onClose}>
            {t('share.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
