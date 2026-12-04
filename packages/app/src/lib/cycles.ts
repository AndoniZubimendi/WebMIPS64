import type { HistEntryView } from '@webmips64/core/view';
import { causeLabel } from './stages';

// Devuelve la causa real registrada para la celda. La vista de ciclos no debe
// mirar el ciclo siguiente: una celda ya mostrada tiene que conservar su
// etiqueta aunque después la instrucción avance.
export function cycleCellCause(entry: HistEntryView, index: number): string | undefined {
  return entry.cells[index]?.cause;
}

// En la vista de ciclos, una etapa que se repite por espera no vuelve a mostrar
// su etiqueta. Las celdas con causa muestran la causa del atasco.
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
