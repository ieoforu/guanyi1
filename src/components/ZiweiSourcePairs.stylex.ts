import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zwPairs: { marginTop: "18px" } });
export const sx = {
  zwPairs: stylex.attrs(styles.zwPairs).class,
};
