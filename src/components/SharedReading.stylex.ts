import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  shared: {
    width: "min(90%, 650px)",
    lineHeight: "2",
    color: "#dfd5c6",
    fontSize: "16px",
  },
});
export const sx = {
  shared: stylex.attrs(styles.shared).class,
};
