import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zctr: { minWidth: "0" } });
export const sx = {
  zctr: stylex.attrs(styles.zctr).class,
};
