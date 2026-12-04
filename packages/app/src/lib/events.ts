import { type Language, translate } from './i18n';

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

export function eventLabel(code: string, language: Language): string {
  switch (code) {
    case 'raw_stall':
      return 'RAW';
    case 'waw_stall':
      return 'WAW';
    case 'war_stall':
      return 'WAR';
    case 'structural_stall':
      return translate(language, 'event.structural');
    case 'branch_taken_stall':
      return 'BTS';
    case 'branch_mispredicted_stall':
      return 'BMS';
    case 'no_such_code_memory':
      return translate(language, 'event.codeError');
    case 'integer_overflow':
      return translate(language, 'event.overflow');
    case 'divide_by_zero':
      return translate(language, 'event.fpDivideByZero');
    case 'uninitialized_memory':
      return translate(language, 'event.uninitializedMemory');
    case 'no_such_data_memory':
      return translate(language, 'event.invalidDataAddress');
    case 'data_misaligned':
      return translate(language, 'event.unalignedAccess');
    case 'unpredictable_delay_slot':
      return translate(language, 'event.unpredictableDelaySlot');
    case 'unpredictable_division':
      return translate(language, 'event.integerDivideByZero');
    case 'waiting_input':
      return translate(language, 'event.waitingInput');
    default:
      return code;
  }
}
