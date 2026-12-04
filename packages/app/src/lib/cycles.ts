import type { HistEntryView } from '@webmips64/core/view';
import { causeLabel } from './stages';

// En la vista de ciclos, una etapa que se repite por espera no vuelve a mostrar
// su etiqueta. Los stalls de ID se muestran como causa y la etiqueta ID queda
// en el último ciclo del bloque, cuando la instrucción avanza.
export function cycleCellLabel(entry: HistEntryView, index: number): string {
  const cell = entry.cells[index];
  if (!cell?.stage) return '';

  if (cell.stage === 'ID') {
    const next = entry.cells[index + 1];
    const prev = entry.cells[index - 1];
    if (next?.stage === 'ID') {
      return next.cause ? causeLabel(next.cause) : cell.cause ? causeLabel(cell.cause) : 'ID';
    }
    if (cell.cause) {
      return next && prev?.stage === 'ID' ? 'ID' : causeLabel(cell.cause);
    }
    return 'ID';
  }

  if (cell.cause) return causeLabel(cell.cause);
  const prev = entry.cells[index - 1];
  if (prev?.stage === cell.stage && cell.stage !== 'WB') return '';
  return cell.stage;
}
