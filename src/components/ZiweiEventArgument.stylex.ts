import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zca: { minWidth: "0" } });
export const sx = {
  zca: stylex.attrs(styles.zca).class,
};
