import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ ztbc: { minWidth: "0" } });
export const sx = {
  ztbc: stylex.attrs(styles.ztbc).class,
};
