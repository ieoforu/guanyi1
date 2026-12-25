import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmPatterns: { paddingTop: "18px", color: "#a99b81", minWidth: "0" },
  qmPatternPairs: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "14px",
  },
  qmPatternChecks: { paddingTop: "16px", marginTop: "24px" },
});
export const sx = {
  qmPatterns: stylex.attrs(styles.qmPatterns).class,
  qmPatternPairs: stylex.attrs(styles.qmPatternPairs).class,
  qmPatternChecks: stylex.attrs(styles.qmPatternChecks).class,
};
