import type { HistEntryView } from '@webmips64/core/view';
import { causeLabel } from './stages';

// Devuelve la causa que debe verse en la celda. En un bloque de stalls de ID,
// la causa se muestra desde el primer ciclo y la etiqueta ID queda en el
// último, cuando la instrucción avanza. El último ciclo ya no debe pintarse
// como atasco.
export function cycleCellCause(entry: HistEntryView, index: number): string | undefined {
  const cell = entry.cells[index];
  if (!cell?.stage) return undefined;
  if (cell.stage !== 'ID') return cell.cause;

  const next = entry.cells[index + 1];
  const prev = entry.cells[index - 1];
  if (next?.stage === 'ID') return next.cause ?? cell.cause;
  if (cell.cause) return next && prev?.stage === 'ID' ? undefined : cell.cause;
  return undefined;
}

// En la vista de ciclos, una etapa que se repite por espera no vuelve a mostrar
// su etiqueta. Los stalls de ID se muestran como causa y la etiqueta ID queda
// en el último ciclo del bloque, cuando la instrucción avanza.
export function cycleCellLabel(entry: HistEntryView, index: number): string {
  const cell = entry.cells[index];
  if (!cell?.stage) return '';

  const cause = cycleCellCause(entry, index);
  if (cause) return causeLabel(cause);
  if (cell.stage === 'ID') return 'ID';

  const prev = entry.cells[index - 1];
  if (prev?.stage === cell.stage && cell.stage !== 'WB') return '';
  return cell.stage;
}
