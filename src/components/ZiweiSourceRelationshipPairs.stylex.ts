import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zrp: { marginTop: "18px", minWidth: "0" } });
export const sx = {
  zrp: stylex.attrs(styles.zrp).class,
};
