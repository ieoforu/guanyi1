import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zpmethod: { minWidth: "0" },
  zpmethodValues: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
  },
});
export const sx = {
  zpmethod: stylex.attrs(styles.zpmethod).class,
  zpmethodValues: stylex.attrs(styles.zpmethodValues).class,
};
