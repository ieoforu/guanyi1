// Public entry points and the submit handler share this switch.
export const QIMEN_CAST_ENABLED = false;
export const QIMEN_PAUSED_MESSAGE = '奇门起卦暂时关闭。仍可查看规则、历史档案及导出记录。';
export function assertQimenCastingEnabled() {
  if (!QIMEN_CAST_ENABLED) throw new Error(QIMEN_PAUSED_MESSAGE);
}
