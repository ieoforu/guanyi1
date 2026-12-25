import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmTimingScale: { minWidth: "0" } });
export const sx = {
  qmTimingScale: stylex.attrs(styles.qmTimingScale).class,
};
