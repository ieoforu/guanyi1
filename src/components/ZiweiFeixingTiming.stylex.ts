import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zft: { marginTop: "22px" } });
export const sx = {
  zft: stylex.attrs(styles.zft).class,
};
