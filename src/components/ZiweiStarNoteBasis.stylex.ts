import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zsnb: { minWidth: "0", marginTop: "14px", paddingTop: "4px" },
});
export const sx = {
  zsnb: stylex.attrs(styles.zsnb).class,
};
