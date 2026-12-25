import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfb: { marginTop: "22px" } });
export const sx = {
  zfb: stylex.attrs(styles.zfb).class,
};
