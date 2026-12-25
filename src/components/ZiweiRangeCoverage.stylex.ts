import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zrc: { minWidth: "0" } });
export const sx = {
  zrc: stylex.attrs(styles.zrc).class,
};
