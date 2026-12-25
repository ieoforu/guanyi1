import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zts: { minWidth: "0" } });
export const sx = {
  zts: stylex.attrs(styles.zts).class,
};
