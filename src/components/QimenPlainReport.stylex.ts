import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmPlainReport: { minWidth: "0" },
  qmPlainStatus: { fontSize: "12px", color: "#9e927e", lineHeight: "2" },
  qmPlainAnswer: { maxWidth: "900px" },
  qmPlainActions: { marginTop: "28px" },
});
export const sx = {
  qmPlainReport: stylex.attrs(styles.qmPlainReport).class,
  qmPlainStatus: stylex.attrs(styles.qmPlainStatus).class,
  qmPlainAnswer: stylex.attrs(styles.qmPlainAnswer).class,
  qmPlainActions: stylex.attrs(styles.qmPlainActions).class,
};
