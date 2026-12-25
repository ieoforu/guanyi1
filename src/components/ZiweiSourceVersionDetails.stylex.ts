import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zsv: { minWidth: "0", paddingTop: "6px", marginTop: "10px" },
});
export const sx = {
  zsv: stylex.attrs(styles.zsv).class,
};
