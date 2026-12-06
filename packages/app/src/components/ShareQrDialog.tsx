// biome-ignore-all lint/a11y/noNoninteractiveTabindex: la URL con scroll debe ser enfocable para poder recorrerla con teclado.
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../hooks/useI18n';

interface ShareQrDialogProps {
  url: string;
  warnings?: string[];
  onClose: () => void;
}

export function ShareQrDialog({ url, warnings = [], onClose }: ShareQrDialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const canCopy = typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.writeText);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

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

  const shareNative = async () => {
    try {
      await navigator.share({ title: 'WebMIPS64', url });
    } catch {
      // El usuario puede cancelar el share nativo.
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el backdrop solo cierra al hacer click fuera del diálogo.
    <div
      className="modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="settings-dialog qr-dialog flex max-h-[min(86vh,760px)] w-[min(680px,100%)] max-w-[560px] flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-surface shadow-[0_24px_64px_rgba(0,0,0,0.35)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-title"
        ref={dialogRef}
      >
        <div className="settings-head flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 id="qr-title" className="m-0 text-[15px] uppercase tracking-[0.08em]">
            {t('share.title')}
          </h2>
          <button
            type="button"
            className="settings-close h-[34px] min-h-[34px] w-[34px] border-0 bg-transparent p-0 text-[22px] leading-none"
            ref={closeRef}
            aria-label={t('share.closeQr')}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {warnings.length > 0 && (
          <p
            className="m-0 border-b border-line bg-warning-bg px-4 py-2 text-xs text-warning-fg"
            role="status"
          >
            {t('app.metadataWarnings', { count: warnings.length })}
          </p>
        )}

        <div className="settings-body qr-body flex min-h-0 flex-1 flex-col items-center gap-2.5 overflow-auto px-4 pb-3 pt-1 text-center">
          {svg ? (
            <img
              className="qr-image aspect-square h-auto w-[min(320px,55vh)] rounded-[10px] border border-line bg-white p-2"
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
              alt={t('share.qrAlt')}
            />
          ) : error ? (
            <p className="qr-error m-0 text-xs text-danger" role="alert">
              {t('share.qrTooLong')}
            </p>
          ) : (
            <p className="hint">{t('share.qrGenerating')}</p>
          )}
          <p className="hint">{t('share.qrHint')}</p>
          <section
            className="qr-url w-full max-h-20 overflow-auto rounded-lg bg-surface-muted p-2 text-left text-[11px] break-all"
            tabIndex={0}
            aria-label={t('share.qrLink')}
          >
            <code>{url}</code>
          </section>
        </div>

        <div className="settings-actions flex items-center gap-2.5 border-t border-line px-4 py-3">
          {canShare && (
            <button type="button" onClick={() => void shareNative()}>
              {t('share.native')}
            </button>
          )}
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
