import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zlbRows: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1px" },
});
export const sx = {
  zlbRows: stylex.attrs(styles.zlbRows).class,
};
