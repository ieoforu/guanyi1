import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmDebtIntegration: { paddingTop: "16px", minWidth: "0" },
});
export const sx = {
  qmDebtIntegration: stylex.attrs(styles.qmDebtIntegration).class,
};
