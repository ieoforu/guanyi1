import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmReadingComparison: { marginTop: "24px", paddingTop: "15px", minWidth: "0" },
});
export const sx = {
  qmReadingComparison: stylex.attrs(styles.qmReadingComparison).class,
};
