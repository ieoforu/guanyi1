import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfcChild: { marginTop: "22px" } });
export const sx = {
  zfcChild: stylex.attrs(styles.zfcChild).class,
};
