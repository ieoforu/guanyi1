import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  observation: {
    borderRadius: "8px",
    lineHeight: "1.8",
    color: "#e3d9e9",
    overflowWrap: "anywhere",
    fontSize: "15px",
  },
  bands: {
    display: "grid",
    gridTemplateColumns: "repeat(3,minmax(0,1fr))",
    gap: "12px",
  },
});
export const sx = {
  observation: stylex.attrs(styles.observation).class,
  bands: stylex.attrs(styles.bands).class,
};
