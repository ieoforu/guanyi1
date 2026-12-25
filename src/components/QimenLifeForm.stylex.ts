import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  topics: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "10px",
  },
});
export const sx = {
  topics: stylex.attrs(styles.topics).class,
};
