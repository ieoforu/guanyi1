import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  inkText: {
    display: "inline-grid",
    position: "relative",
    whiteSpace: "pre-line",
  },
  inkCaret: { display: "inline-block", width: "1px", height: ".85em" },
});
export const sx = {
  inkText: stylex.attrs(styles.inkText).class,
  inkCaret: stylex.attrs(styles.inkCaret).class,
};
