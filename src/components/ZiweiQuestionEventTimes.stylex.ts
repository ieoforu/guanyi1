import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zqWindowWording: {
    display: "block",
    fontSize: "12px",
    lineHeight: "1.9",
    color: "#a48bad",
    marginTop: "6px",
    overflowWrap: "anywhere",
  },
  zqEventTimes: { paddingTop: "18px", minWidth: "0" },
  zqTimeActions: { display: "flex", flexWrap: "wrap", gap: "9px" },
});
export const sx = {
  zqWindowWording: stylex.attrs(styles.zqWindowWording).class,
  zqEventTimes: stylex.attrs(styles.zqEventTimes).class,
  zqTimeActions: stylex.attrs(styles.zqTimeActions).class,
};
