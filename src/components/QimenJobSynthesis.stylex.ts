import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmJobSynthesis: { paddingTop: "16px", minWidth: "0" },
});
export const sx = {
  qmJobSynthesis: stylex.attrs(styles.qmJobSynthesis).class,
};
