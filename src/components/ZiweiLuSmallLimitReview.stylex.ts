import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zsl: { marginTop: "25px" } });
export const sx = {
  zsl: stylex.attrs(styles.zsl).class,
};
