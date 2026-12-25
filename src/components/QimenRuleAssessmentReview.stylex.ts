import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmRuleReview: { minWidth: "0" } });
export const sx = {
  qmRuleReview: stylex.attrs(styles.qmRuleReview).class,
};
