import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  lifeReport: {
    display: "grid",
    gridTemplateColumns: "minmax(0,1fr)",
    rowGap: "16px",
  },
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
  positions: stylex.attrs(styles.positions).class,
  columns: stylex.attrs(styles.columns).class,
};
