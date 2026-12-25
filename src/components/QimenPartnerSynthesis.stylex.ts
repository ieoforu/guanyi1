import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmPartnerSynthesis: { paddingTop: "16px", minWidth: "0" },
});
export const sx = {
  qmPartnerSynthesis: stylex.attrs(styles.qmPartnerSynthesis).class,
};
