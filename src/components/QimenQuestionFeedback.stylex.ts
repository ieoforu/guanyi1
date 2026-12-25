import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmQuestionFeedback: { minWidth: "0" } });
export const sx = {
  qmQuestionFeedback: stylex.attrs(styles.qmQuestionFeedback).class,
};
