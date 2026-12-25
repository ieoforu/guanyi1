import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmIndependent: { minWidth: "0" } });
export const sx = {
  qmIndependent: stylex.attrs(styles.qmIndependent).class,
};
