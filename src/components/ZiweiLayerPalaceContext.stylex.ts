import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zlpc: { minWidth: "0", borderRadius: "5px" } });
export const sx = {
  zlpc: stylex.attrs(styles.zlpc).class,
};
