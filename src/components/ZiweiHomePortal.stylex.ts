import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zwHomePortal: {
    maxWidth: "1320px",
    minHeight: "90svh",
    display: "grid",
    gridTemplateColumns: "1.1fr 1fr",
    gap: "6%",
    alignItems: "center",
    position: "relative",
    isolation: "isolate",
  },
  zwHomeEyebrow: {
    color: "#b19bc0",
    fontSize: "12px",
    letterSpacing: ".18em",
  },
});
export const sx = {
  zwHomePortal: stylex.attrs(styles.zwHomePortal).class,
  zwHomeEyebrow: stylex.attrs(styles.zwHomeEyebrow).class,
};
