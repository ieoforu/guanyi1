import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  ztLines: {
    position: "absolute",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "2",
  },
});
export const sx = {
  ztLines: stylex.attrs(styles.ztLines).class,
};
