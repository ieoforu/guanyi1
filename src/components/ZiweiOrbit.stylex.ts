import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  dial: {
    position: "relative",
    width: "100%",
    aspectRatio: "1 / 1",
    isolation: "isolate",
    userSelect: "none",
  },
  point: {
    display: "block",
    position: "absolute",
    padding: 0,
    borderWidth: 0,
    borderRadius: "50%",
    backgroundColor: "transparent",
    cursor: "pointer",
    transform: "translate(-50%,-50%)",
  },
});
export const sx = {
  dial: stylex.attrs(styles.dial).class,
  point: stylex.attrs(styles.point).class,
};
