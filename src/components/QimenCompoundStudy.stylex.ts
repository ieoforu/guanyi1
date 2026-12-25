import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmCompound: { paddingTop: "16px", minWidth: "0" },
});
export const sx = {
  qmCompound: stylex.attrs(styles.qmCompound).class,
};
