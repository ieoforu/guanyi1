import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zsc: { minWidth: "0" } });
export const sx = {
  zsc: stylex.attrs(styles.zsc).class,
};
