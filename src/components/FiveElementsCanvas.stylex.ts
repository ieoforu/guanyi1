import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  fiveElementsCanvas: { display: "block", width: "100%", height: "420px" },
});
export const sx = {
  fiveElementsCanvas: stylex.attrs(styles.fiveElementsCanvas).class,
};
