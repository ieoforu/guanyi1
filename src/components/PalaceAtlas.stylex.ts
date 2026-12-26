import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  body: {
    display: "grid",
    alignItems: "center",
    justifyItems: "center",
    width: "100%",
    maxWidth: "1180px",
    marginInline: "auto",
    position: "relative",
    zIndex: 1,
  },
  modes: {
    display: "inline-flex",
    alignItems: "center",
    gap: "26px",
  },
  mode: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    minHeight: "44px",
    padding: "0 3px",
    fontFamily: "var(--gy-song)",
    fontSize: "16px",
  },
  squares: {
    position: "absolute",
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0,1fr))",
    gridTemplateRows: "repeat(3, minmax(0,1fr))",
    inset: "22.7272727%", // Each palace spans 120 of the 660 drawing units.
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    flexWrap: "wrap",
  },
  action: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    fontFamily: "var(--gy-song)",
    minHeight: "44px",
    padding: 0,
    cursor: "pointer",
    color: { default: "#ecc785", ":hover": "#fff1c9" },
  },
});
export const sx = {
  body: stylex.attrs(styles.body).class,
  modes: stylex.attrs(styles.modes).class,
  mode: stylex.attrs(styles.mode).class,
  squares: stylex.attrs(styles.squares).class,
  row: stylex.attrs(styles.row).class,
  action: stylex.attrs(styles.action).class,
};
