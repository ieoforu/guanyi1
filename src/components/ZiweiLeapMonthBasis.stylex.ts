import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zlb: { minWidth: "0" } });
export const sx = {
  zlb: stylex.attrs(styles.zlb).class,
};
