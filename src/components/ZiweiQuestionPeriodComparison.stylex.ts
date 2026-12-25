import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zpc: { minWidth: "0", marginTop: "20px", paddingTop: "15px" },
});
export const sx = {
  zpc: stylex.attrs(styles.zpc).class,
};
