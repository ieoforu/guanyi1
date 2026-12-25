import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfcContact: { marginTop: "22px" } });
export const sx = {
  zfcContact: stylex.attrs(styles.zfcContact).class,
};
