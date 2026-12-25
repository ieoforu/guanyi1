import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zms: { minWidth: "0", overflowWrap: "anywhere" },
});
export const sx = {
  zms: stylex.attrs(styles.zms).class,
};
