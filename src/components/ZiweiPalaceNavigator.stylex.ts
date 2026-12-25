import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zpn: { minWidth: "0", borderRadius: "7px" },
  zpnActions: { display: "flex", flexWrap: "wrap", gap: "10px" },
});
export const sx = {
  zpn: stylex.attrs(styles.zpn).class,
  zpnActions: stylex.attrs(styles.zpnActions).class,
};
