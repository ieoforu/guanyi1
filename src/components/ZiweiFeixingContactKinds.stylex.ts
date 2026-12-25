import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfcKinds: { marginTop: "22px" } });
export const sx = {
  zfcKinds: stylex.attrs(styles.zfcKinds).class,
};
