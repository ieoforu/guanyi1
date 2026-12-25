import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zpsm: { minWidth: "0", marginTop: "12px" } });
export const sx = {
  zpsm: stylex.attrs(styles.zpsm).class,
};
