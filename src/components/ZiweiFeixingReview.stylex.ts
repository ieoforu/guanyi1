import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zfReview: { marginTop: "25px" } });
export const sx = {
  zfReview: stylex.attrs(styles.zfReview).class,
};
