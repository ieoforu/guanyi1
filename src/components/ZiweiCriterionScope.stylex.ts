import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zqCriterionScope: {
    minWidth: "0",
    maxWidth: "100%",
    fontSize: "13px",
    lineHeight: "1.9",
    overflowWrap: "anywhere",
    color: "#bda6c8",
  },
});
export const sx = {
  zqCriterionScope: stylex.attrs(styles.zqCriterionScope).class,
};
