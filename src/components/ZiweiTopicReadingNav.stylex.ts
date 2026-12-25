import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ ztrn: { minWidth: "0", borderRadius: "6px" } });
export const sx = {
  ztrn: stylex.attrs(styles.ztrn).class,
};
