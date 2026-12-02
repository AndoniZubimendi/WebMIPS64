// Colores originales de WinMIPS64/QtMips64.
export const STAGE_COLORS = {
  IF: '#ffff00',
  ID: '#00ffff',
  EX: '#ff0000',
  MEM: '#00ff00',
  WB: '#ff00ff',
  A: '#008000',
  M: '#008080',
  DIV: '#808000',
} as const;

export function stageColor(stage: string): string {
  if (stage.startsWith('A')) return STAGE_COLORS.A;
  if (stage.startsWith('M')) return STAGE_COLORS.M;
  return STAGE_COLORS[stage as keyof typeof STAGE_COLORS] ?? '#808080';
}

export function textOnStage(color: string): string {
  return color === STAGE_COLORS.A || color === STAGE_COLORS.M || color === STAGE_COLORS.DIV
    ? '#ffffff'
    : '#000000';
}

export function causeLabel(cause: string): string {
  switch (cause) {
    case 'branch_taken':
      return 'BTS';
    case 'branch_mispredicted':
      return 'BMS';
    case 'structural':
      return 'STR';
    default:
      return cause.toUpperCase();
  }
}
