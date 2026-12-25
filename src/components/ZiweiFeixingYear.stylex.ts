import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfy: { marginTop: "22px" } });
export const sx = {
  zfy: stylex.attrs(styles.zfy).class,
};
