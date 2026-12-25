import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zwPaired: { marginTop: "22px" } });
export const sx = {
  zwPaired: stylex.attrs(styles.zwPaired).class,
};
