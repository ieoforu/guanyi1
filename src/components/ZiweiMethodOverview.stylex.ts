import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zmo: { minWidth: "0" } });
export const sx = {
  zmo: stylex.attrs(styles.zmo).class,
};
