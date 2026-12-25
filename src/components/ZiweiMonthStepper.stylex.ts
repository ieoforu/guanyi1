import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zmsActions: { display: "flex", flexWrap: "wrap" },
});
export const sx = {
  zmsActions: stylex.attrs(styles.zmsActions).class,
};
