import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zcf: { marginTop: "16px", minWidth: "0" } });
export const sx = {
  zcf: stylex.attrs(styles.zcf).class,
};
