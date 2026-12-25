import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  path: {
    borderRadius: "8px",
    fontSize: "15px",
    color: "#dfd4e4",
    lineHeight: "1.85",
    overflowWrap: "anywhere",
  },
});
export const sx = {
  path: stylex.attrs(styles.path).class,
};
