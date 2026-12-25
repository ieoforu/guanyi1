import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zTransformReview: { marginTop: "25px", paddingTop: "20px" },
});
export const sx = {
  zTransformReview: stylex.attrs(styles.zTransformReview).class,
};
