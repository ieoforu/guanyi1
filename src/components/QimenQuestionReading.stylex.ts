import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmQuestionReading: { minWidth: "0" } });
export const sx = {
  qmQuestionReading: stylex.attrs(styles.qmQuestionReading).class,
};
