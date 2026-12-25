import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  hexagramCanvas: { display: "block", width: "82px", height: "92px" },
});
export const sx = {
  hexagramCanvas: stylex.attrs(styles.hexagramCanvas).class,
};
