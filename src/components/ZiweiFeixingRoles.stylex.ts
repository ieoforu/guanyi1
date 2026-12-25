import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zfRoleControls: {
    display: "flex",
    alignItems: "end",
    gap: "18px",
    flexWrap: "wrap",
  },
});
export const sx = {
  zfRoleControls: stylex.attrs(styles.zfRoleControls).class,
};
