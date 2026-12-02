import type { LeftView, SideView } from '../lib/ui';

interface DesktopViewbarProps {
  leftView: LeftView;
  sideView: SideView;
  onChangeLeftView: (view: LeftView) => void;
  onChangeSideView: (view: SideView) => void;
  onOpenSettings: () => void;
}

export function DesktopViewbar({
  leftView,
  sideView,
  onChangeLeftView,
  onChangeSideView,
  onOpenSettings,
}: DesktopViewbarProps) {
  return (
    <div className="desktop-viewbar" role="toolbar" aria-label="Vistas de escritorio">
      <fieldset className="viewbar-group viewbar-program" aria-label="Vista del programa">
        <span className="viewbar-label">Programa</span>
        <button
          type="button"
          className={leftView === 'editor' ? 'active' : ''}
          aria-pressed={leftView === 'editor'}
          onClick={() => onChangeLeftView('editor')}
        >
          Editor
        </button>
        <button
          type="button"
          className={leftView === 'code' ? 'active' : ''}
          aria-pressed={leftView === 'code'}
          onClick={() => onChangeLeftView('code')}
        >
          Código
        </button>
      </fieldset>
      <fieldset className="viewbar-group viewbar-output" aria-label="Vista de salida">
        <span className="viewbar-label">Salida</span>
        <button
          type="button"
          className={sideView === 'terminal' ? 'active' : ''}
          aria-pressed={sideView === 'terminal'}
          onClick={() => onChangeSideView('terminal')}
        >
          Terminal
        </button>
        <button
          type="button"
          className={sideView === 'events' ? 'active' : ''}
          aria-pressed={sideView === 'events'}
          onClick={() => onChangeSideView('events')}
        >
          Eventos
        </button>
      </fieldset>
      <button
        type="button"
        className="viewbar-settings"
        aria-label="Ajustes"
        title="Ajustes"
        onClick={onOpenSettings}
      >
        ⚙ Ajustes
      </button>
    </div>
  );
}
