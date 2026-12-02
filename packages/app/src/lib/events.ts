export function isStallEvent(code: string): boolean {
  return code.endsWith('_stall');
}

export function isErrorEvent(code: string): boolean {
  return [
    'no_such_code_memory',
    'integer_overflow',
    'divide_by_zero',
    'uninitialized_memory',
    'no_such_data_memory',
    'data_misaligned',
    'unpredictable_delay_slot',
    'unpredictable_division',
  ].includes(code);
}

export function eventLabel(code: string): string {
  switch (code) {
    case 'raw_stall':
      return 'RAW';
    case 'waw_stall':
      return 'WAW';
    case 'war_stall':
      return 'WAR';
    case 'structural_stall':
      return 'Estructural';
    case 'branch_taken_stall':
      return 'BTS';
    case 'branch_mispredicted_stall':
      return 'BMS';
    case 'no_such_code_memory':
      return 'Error de código';
    case 'integer_overflow':
      return 'Overflow';
    case 'divide_by_zero':
      return 'División FP por 0';
    case 'uninitialized_memory':
      return 'Memoria sin inicializar';
    case 'no_such_data_memory':
      return 'Dirección de datos inválida';
    case 'data_misaligned':
      return 'Acceso desalineado';
    case 'unpredictable_delay_slot':
      return 'Delay slot impredecible';
    case 'unpredictable_division':
      return 'División entera por 0';
    case 'waiting_input':
      return 'Esperando entrada';
    default:
      return code;
  }
}
