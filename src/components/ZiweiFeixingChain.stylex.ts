import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfChain: { marginTop: "22px" } });
export const sx = {
  zfChain: stylex.attrs(styles.zfChain).class,
};
