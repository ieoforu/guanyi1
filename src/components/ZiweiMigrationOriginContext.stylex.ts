import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zmoc: { borderRadius: "5px", minWidth: "0" } });
export const sx = {
  zmoc: stylex.attrs(styles.zmoc).class,
};
