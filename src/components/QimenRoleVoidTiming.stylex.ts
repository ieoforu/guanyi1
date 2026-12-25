import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmRoleVoid: { paddingTop: "16px", minWidth: "0" },
});
export const sx = {
  qmRoleVoid: stylex.attrs(styles.qmRoleVoid).class,
};
