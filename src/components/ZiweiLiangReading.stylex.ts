import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  fxReader: { lineHeight: "1.75", color: "#e0d7e5" },
  fxSelect: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(150px,100%),1fr))",
    gap: "10px",
  },
});
export const sx = {
  fxReader: stylex.attrs(styles.fxReader).class,
  fxSelect: stylex.attrs(styles.fxSelect).class,
};
