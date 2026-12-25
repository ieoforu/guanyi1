import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmStates: { paddingTop: "18px", color: "#a99b81" },
  qmStateGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "15px",
    marginBottom: "25px",
  },
});
export const sx = {
  qmStates: stylex.attrs(styles.qmStates).class,
  qmStateGrid: stylex.attrs(styles.qmStateGrid).class,
};
