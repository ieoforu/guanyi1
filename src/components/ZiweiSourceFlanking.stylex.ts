import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zwFlank: { marginTop: "18px" } });
export const sx = {
  zwFlank: stylex.attrs(styles.zwFlank).class,
};
