import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zwSource: { marginTop: "25px" },
  zwSourceFlow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "15px",
    fontSize: "13px",
    color: "#ad91bd",
  },
});
export const sx = {
  zwSource: stylex.attrs(styles.zwSource).class,
  zwSourceFlow: stylex.attrs(styles.zwSourceFlow).class,
};
