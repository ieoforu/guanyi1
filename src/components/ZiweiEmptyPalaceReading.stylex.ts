import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zep: { minWidth: "0", marginTop: "24px", paddingTop: "22px" },
});
export const sx = {
  zep: stylex.attrs(styles.zep).class,
};
