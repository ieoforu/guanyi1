import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  row: {
    display: "flex",
    alignItems: "center",
    gap: "4px 14px",
    flexWrap: "wrap",
  },
  modes: {
    display: "grid",
    gridTemplateColumns: "repeat(3,minmax(0,1fr))",
    gap: "4px",
    borderRadius: "12px",
    padding: "4px",
  },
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
  row: stylex.attrs(styles.row).class,
  modes: stylex.attrs(styles.modes).class,
  zrSave: stylex.attrs(styles.zrSave).class,
  zrTabs: stylex.attrs(styles.zrTabs).class,
  zrCandidates: stylex.attrs(styles.zrCandidates).class,
};
