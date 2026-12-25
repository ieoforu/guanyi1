import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  ztSource: { minWidth: "0" },
  ztBodies: { display: "flex", gap: "10px", flexWrap: "wrap" },
});
export const sx = {
  ztSource: stylex.attrs(styles.ztSource).class,
  ztBodies: stylex.attrs(styles.ztBodies).class,
};
