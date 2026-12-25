import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zrSave: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px 20px",
  },
  zrTabs: {
    display: "grid",
    gridTemplateColumns: "repeat(4,1fr)",
  },
  zrCandidates: {
    display: "grid",
    gap: "8px",
    color: "#edce9c",
  },
});
export const sx = {
  zrSave: stylex.attrs(styles.zrSave).class,
  zrTabs: stylex.attrs(styles.zrTabs).class,
  zrCandidates: stylex.attrs(styles.zrCandidates).class,
};
