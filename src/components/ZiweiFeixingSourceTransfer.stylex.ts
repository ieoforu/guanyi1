import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfTransfer: { marginTop: "22px" } });
export const sx = {
  zfTransfer: stylex.attrs(styles.zfTransfer).class,
};
