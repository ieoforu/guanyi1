import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zyTiming: { marginTop: "28px" },
  zyOverline: { fontSize: "13px", letterSpacing: ".12em", color: "#b69ac6" },
  zyLayerTabs: {
    display: "flex",
    flexWrap: "wrap",
    gap: "20px",
    marginTop: "23px",
  },
  zyCalendarHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
  },
  zyMonths: {
    display: "grid",
    gridTemplateColumns: "repeat(3,1fr)",
    gap: "1px",
  },
  zyFrameLabel: {
    display: "block",
    fontSize: "12px",
    color: "#c8ab94",
    marginBottom: "4px",
  },
  zyJoint: { marginTop: "24px" },
  zyLayerPalace: { minWidth: "0" },
  zyStarOrigin: {
    minWidth: "0",
    maxWidth: "100%",
    minHeight: "44px",
    borderRadius: "4px",
    color: "#ddc6e6",
    fontSize: "13px",
    lineHeight: "1.9",
    textAlign: "left",
    whiteSpace: "normal",
    overflowWrap: "anywhere",
  },
});
export const sx = {
  zyTiming: stylex.attrs(styles.zyTiming).class,
  zyOverline: stylex.attrs(styles.zyOverline).class,
  zyLayerTabs: stylex.attrs(styles.zyLayerTabs).class,
  zyCalendarHead: stylex.attrs(styles.zyCalendarHead).class,
  zyMonths: stylex.attrs(styles.zyMonths).class,
  zyFrameLabel: stylex.attrs(styles.zyFrameLabel).class,
  zyJoint: stylex.attrs(styles.zyJoint).class,
  zyLayerPalace: stylex.attrs(styles.zyLayerPalace).class,
  zyStarOrigin: stylex.attrs(styles.zyStarOrigin).class,
};
