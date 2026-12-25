import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  znpMarker: { display: "block", color: "#aebdc8" },
  znp: { minWidth: "0" },
  znpSummary: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px 24px",
  },
  znpFilter: { maxWidth: "330px" },
  znpActions: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" },
});
export const sx = {
  znpMarker: stylex.attrs(styles.znpMarker).class,
  znp: stylex.attrs(styles.znp).class,
  znpSummary: stylex.attrs(styles.znpSummary).class,
  znpFilter: stylex.attrs(styles.znpFilter).class,
  znpActions: stylex.attrs(styles.znpActions).class,
};
