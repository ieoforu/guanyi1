import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  pattern: {
    fontSize: "15px",
    lineHeight: "1.85",
    overflowWrap: "anywhere",
    color: "#d7cce1",
  },
});
export const sx = {
  pattern: stylex.attrs(styles.pattern).class,
};
