import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zqWindowNav: { marginTop: "15px", minWidth: "0" },
  zqWindowActions: { display: "flex", flexWrap: "wrap", gap: "9px" },
});
export const sx = {
  zqWindowNav: stylex.attrs(styles.zqWindowNav).class,
  zqWindowActions: stylex.attrs(styles.zqWindowActions).class,
};
