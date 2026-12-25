import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zps: { minWidth: "0" } });
export const sx = {
  zps: stylex.attrs(styles.zps).class,
};
