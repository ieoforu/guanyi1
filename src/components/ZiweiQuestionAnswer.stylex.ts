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
  zqHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "18px",
  },
  zqEvents: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
    paddingTop: "20px",
  },
  zqNavigation: { display: "flex", flexWrap: "wrap", gap: "10px" },
});
export const sx = {
  zqWindowWording: stylex.attrs(styles.zqWindowWording).class,
  zqHead: stylex.attrs(styles.zqHead).class,
  zqEvents: stylex.attrs(styles.zqEvents).class,
  zqNavigation: stylex.attrs(styles.zqNavigation).class,
};
