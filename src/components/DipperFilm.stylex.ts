import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  row: {
    display: "flex",
    alignItems: "center",
  },
  tap: {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    minWidth: "44px",
    minHeight: "44px",
    gap: "6px",
    padding: "0",
    backgroundColor: "transparent",
    borderWidth: 0,
    cursor: "pointer",
    touchAction: "manipulation",
  },
});
export const sx = {
  row: stylex.attrs(styles.row).class,
  tap: stylex.attrs(styles.tap).class,
};
