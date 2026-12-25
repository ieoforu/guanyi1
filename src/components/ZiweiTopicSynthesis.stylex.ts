import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zsyMethod: { marginTop: "28px", paddingTop: "18px" },
  zsyStatuses: {
    display: "flex",
    flexWrap: "wrap",
    gap: "4px 10px",
    minWidth: "0",
    maxWidth: "100%",
  },
  zsyReturnActions: { display: "flex", flexWrap: "wrap", gap: "10px" },
});
export const sx = {
  zsyMethod: stylex.attrs(styles.zsyMethod).class,
  zsyStatuses: stylex.attrs(styles.zsyStatuses).class,
  zsyReturnActions: stylex.attrs(styles.zsyReturnActions).class,
};
