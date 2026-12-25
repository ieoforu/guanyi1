import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ wordmark: { minHeight: "44px" } });
export const sx = {
  wordmark: stylex.attrs(styles.wordmark).class,
};
