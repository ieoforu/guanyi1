import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zwBorrow: { marginTop: "20px" } });
export const sx = {
  zwBorrow: stylex.attrs(styles.zwBorrow).class,
};
