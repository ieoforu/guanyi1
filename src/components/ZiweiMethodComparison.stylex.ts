import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zmethod: { minWidth: "0" } });
export const sx = {
  zmethod: stylex.attrs(styles.zmethod).class,
};
