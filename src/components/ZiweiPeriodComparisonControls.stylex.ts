import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  ztp: { minWidth: "0", marginTop: "24px", paddingTop: "9px" },
});
export const sx = {
  ztp: stylex.attrs(styles.ztp).class,
};
