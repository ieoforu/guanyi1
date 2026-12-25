import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zssResults: { minWidth: "0" },
  zssFilters: {
    display: "flex",
    flexWrap: "wrap",
    gap: "14px",
    alignItems: "end",
    minWidth: "0",
  },
});
export const sx = {
  zssResults: stylex.attrs(styles.zssResults).class,
  zssFilters: stylex.attrs(styles.zssFilters).class,
};
