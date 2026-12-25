import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmRouteState: {
    minHeight: "70svh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
    textAlign: "center",
    color: "#d4c49e",
  },
  qmRouteCaption: { letterSpacing: ".25em" },
  qmRouteGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3,13px)",
    gap: "6px",
  },
  qmRouteActions: {
    display: "flex",
    alignItems: "center",
    gap: "24px",
    flexWrap: "wrap",
    justifyContent: "center",
  },
});
export const sx = {
  qmRouteState: stylex.attrs(styles.qmRouteState).class,
  qmRouteCaption: stylex.attrs(styles.qmRouteCaption).class,
  qmRouteGrid: stylex.attrs(styles.qmRouteGrid).class,
  qmRouteActions: stylex.attrs(styles.qmRouteActions).class,
};
