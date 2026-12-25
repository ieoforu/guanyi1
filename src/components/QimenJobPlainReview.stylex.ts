import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmJobPlainReview: { borderRadius: "10px", minWidth: "0" },
});
export const sx = {
  qmJobPlainReview: stylex.attrs(styles.qmJobPlainReview).class,
};
