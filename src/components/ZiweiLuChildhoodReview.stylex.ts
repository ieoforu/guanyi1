import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zlc: { marginTop: "25px" } });
export const sx = {
  zlc: stylex.attrs(styles.zlc).class,
};
