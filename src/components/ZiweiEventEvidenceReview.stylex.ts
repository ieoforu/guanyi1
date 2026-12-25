import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zee: { minWidth: "0" },
  zeeActions: { display: "flex", flexWrap: "wrap", gap: "10px" },
});
export const sx = {
  zee: stylex.attrs(styles.zee).class,
  zeeActions: stylex.attrs(styles.zeeActions).class,
};
