import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmRuleAssessment: { marginTop: "22px", minWidth: "0" },
});
export const sx = {
  qmRuleAssessment: stylex.attrs(styles.qmRuleAssessment).class,
};
