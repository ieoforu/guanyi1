import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmAdverse: { paddingTop: "18px", minWidth: "0" },
});
export const sx = {
  qmAdverse: stylex.attrs(styles.qmAdverse).class,
};
