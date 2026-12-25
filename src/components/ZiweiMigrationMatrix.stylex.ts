import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zmm: { minWidth: "0", marginTop: "14px" },
  zmmValues: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "14px",
  },
  zmmValue: { minWidth: "0", borderRadius: "4px" },
});
export const sx = {
  zmm: stylex.attrs(styles.zmm).class,
  zmmValues: stylex.attrs(styles.zmmValues).class,
  zmmValue: stylex.attrs(styles.zmmValue).class,
};
