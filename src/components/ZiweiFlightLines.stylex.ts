import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zpFlightSvg: {
    position: "absolute",
    width: "100%",
    height: "100%",
    zIndex: "2",
    pointerEvents: "none",
  },
});
export const sx = {
  zpFlightSvg: stylex.attrs(styles.zpFlightSvg).class,
};
