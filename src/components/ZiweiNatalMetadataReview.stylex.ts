import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ znmr: { minWidth: "0" } });
export const sx = {
  znmr: stylex.attrs(styles.znmr).class,
};
