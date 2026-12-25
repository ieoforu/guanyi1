import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zsl: { minWidth: "0" },
  zslControls: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "end",
    gap: "14px",
  },
});
export const sx = {
  zsl: stylex.attrs(styles.zsl).class,
  zslControls: stylex.attrs(styles.zslControls).class,
};
