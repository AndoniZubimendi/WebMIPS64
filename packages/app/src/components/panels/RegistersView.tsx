import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { collectUsedRegisters } from '../../lib/registers';
import type { RegisterTab } from '../../lib/ui';

function tabClass(active: boolean): string {
  return `min-h-8 flex-1 rounded-lg border-0 px-1.5 py-1 text-[11px] font-semibold hover:bg-surface-muted max-[420px]:px-0.5 ${
    active ? 'bg-surface-muted text-brand-text' : 'bg-transparent text-ink-muted'
  }`;
}

interface RegistersViewProps {
  snapshot: SnapshotView | null;
  program: ProgramView | null;
  registerTab: RegisterTab;
  onRegisterTabChange: (tab: RegisterTab) => void;
  onlyUsedRegisters: boolean;
  onOnlyUsedRegistersChange: (value: boolean) => void;
}

export function RegistersView({
  snapshot,
  program,
  registerTab,
  onRegisterTabChange,
  onlyUsedRegisters,
  onOnlyUsedRegistersChange,
}: RegistersViewProps) {
  const { t } = useI18n();
  const usedRegisters = collectUsedRegisters(program, snapshot);
  const integerRegisters = (snapshot?.regs ?? [])
    .map((reg, index) => ({ reg, index }))
    .filter(({ index }) => !onlyUsedRegisters || usedRegisters.int.has(index));
  const floatRegisters = (snapshot?.fregs ?? [])
    .map((reg, index) => ({ reg, index }))
    .filter(({ index }) => !onlyUsedRegisters || usedRegisters.fp.has(index));

  return (
    <>
      <div className="memory-toolbar flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <fieldset
          className="segmented reg-tabs m-0 flex min-w-0 flex-1 gap-1 border-0 p-0"
          aria-label={t('machine.registerTypeAria')}
        >
          <button
            type="button"
            className={tabClass(registerTab === 'int')}
            aria-pressed={registerTab === 'int'}
            onClick={() => onRegisterTabChange('int')}
          >
            {t('machine.integerRegisters')}
          </button>
          <button
            type="button"
            className={tabClass(registerTab === 'fp')}
            aria-pressed={registerTab === 'fp'}
            onClick={() => onRegisterTabChange('fp')}
          >
            {t('machine.floatingPoint')}
          </button>
        </fieldset>
        <label className="inline-flex items-center gap-[7px] text-xs text-ink-muted">
          <input
            type="checkbox"
            className="size-4 accent-brand-text"
            checked={onlyUsedRegisters}
            onChange={(event) => onOnlyUsedRegistersChange(event.target.checked)}
          />
          {t('machine.onlyUsed')}
        </label>
      </div>
      {registerTab === 'int' ? (
        integerRegisters.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-ink-muted">
            {t('machine.noUsedRegisters')}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-3 gap-y-px px-3 py-2">
            {integerRegisters.map(({ reg, index }) => (
              <div
                className="reg-row flex items-baseline justify-between gap-2.5 rounded-md px-1.5 py-[5px] odd:bg-surface-muted"
                key={`r${index}`}
              >
                <span className="reg-name min-w-[52px] font-mono text-xs text-ink-muted">
                  {reg.name}
                </span>
                <span
                  className={`reg-value font-mono source-${reg.source} truncate text-xs tracking-[0.02em]`}
                >
                  {reg.value}
                </span>
              </div>
            ))}
          </div>
        )
      ) : floatRegisters.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-ink-muted">
          {t('machine.noUsedRegisters')}
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-3 gap-y-px px-3 py-2">
          {floatRegisters.map(({ reg, index }) => (
            <div
              className="reg-row flex items-baseline justify-between gap-2.5 rounded-md px-1.5 py-[5px] odd:bg-surface-muted"
              key={`f${index}`}
            >
              <span className="reg-name min-w-[52px] font-mono text-xs text-ink-muted">
                {reg.name}
              </span>
              <span
                className={`reg-value font-mono source-${reg.source} truncate text-xs tracking-[0.02em]`}
              >
                {reg.bits}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
