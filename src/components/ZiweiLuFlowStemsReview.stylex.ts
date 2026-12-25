import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zlf: { marginTop: "25px" } });
export const sx = {
  zlf: stylex.attrs(styles.zlf).class,
};
