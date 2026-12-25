import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmTimingStudy: { paddingTop: "18px", minWidth: "0" },
  qmTimingDeferred: { marginTop: "22px", paddingTop: "14px" },
});
export const sx = {
  qmTimingStudy: stylex.attrs(styles.qmTimingStudy).class,
  qmTimingDeferred: stylex.attrs(styles.qmTimingDeferred).class,
};
