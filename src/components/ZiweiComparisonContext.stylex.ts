import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zcc: { minWidth: "0" } });
export const sx = {
  zcc: stylex.attrs(styles.zcc).class,
};
