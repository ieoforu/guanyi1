import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zrLiang: { borderRadius: "14px" },
  zrReading: {
    maxWidth: "960px",
    color: "#e0d7e5",
    lineHeight: "1.85",
    letterSpacing: ".025em",
    overflowWrap: "anywhere",
  },
  zrLens: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
    fontSize: "14px",
    color: "#cbb5d1",
  },
  zrStep: {
    display: "grid",
    gridTemplateColumns: "48px minmax(0,1fr) 48px",
    gap: "8px",
    maxWidth: "410px",
  },
  zrDate: { display: "grid", minWidth: "0" },
  zrDecade: { maxWidth: "460px" },
});
export const sx = {
  zrLiang: stylex.attrs(styles.zrLiang).class,
  zrReading: stylex.attrs(styles.zrReading).class,
  zrLens: stylex.attrs(styles.zrLens).class,
  zrStep: stylex.attrs(styles.zrStep).class,
  zrDate: stylex.attrs(styles.zrDate).class,
  zrDecade: stylex.attrs(styles.zrDecade).class,
};
