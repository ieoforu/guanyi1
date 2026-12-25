import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfd: { marginTop: "22px" } });
export const sx = {
  zfd: stylex.attrs(styles.zfd).class,
};
