import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  lifeReport: {
    display: "grid",
    gridTemplateColumns: "minmax(0,1fr)",
    rowGap: "16px",
  },
  original: { color: "#e4c285", paddingBottom: "12px", fontSize: "15px" },
  bridge: {
    marginBlock: "16px",
    paddingInline: "16px",
    paddingBlock: "13px",
    borderRadius: "7px",
    backgroundColor: "#d8b6750d",
    borderInlineStartColor: "#c6a766",
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: "2px",
    fontSize: "15px",
  },
  revisit: {
    paddingTop: "14px",
    fontSize: "15px",
  },
  lesson: { marginTop: "10px", fontSize: "15px" },
  positions: { display: "flex", flexWrap: "wrap", gap: "0 18px" },
  columns: {
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0,1fr) minmax(0,1fr)",
      "@media (max-width: 760px)": "minmax(0,1fr)",
    },
    columnGap: "8%",
    rowGap: "18px",
  },
});
export const sx = {
  lifeReport: stylex.attrs(styles.lifeReport).class,
  original: stylex.attrs(styles.original).class,
  bridge: stylex.attrs(styles.bridge).class,
  revisit: stylex.attrs(styles.revisit).class,
  lesson: stylex.attrs(styles.lesson).class,
  positions: stylex.attrs(styles.positions).class,
  columns: stylex.attrs(styles.columns).class,
};
