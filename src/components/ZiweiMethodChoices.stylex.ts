import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zmc: { minWidth: "0", paddingTop: "18px" } });
export const sx = {
  zmc: stylex.attrs(styles.zmc).class,
};
