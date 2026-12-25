import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zlgBasis: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "18px",
    fontSize: "14px",
  },
  zlgRows: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1px" },
});
export const sx = {
  zlgBasis: stylex.attrs(styles.zlgBasis).class,
  zlgRows: stylex.attrs(styles.zlgRows).class,
};
