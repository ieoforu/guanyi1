import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  navSigil: { width: "20px", height: "20px", flexShrink: "0" },
});
export const sx = {
  navSigil: stylex.attrs(styles.navSigil).class,
};
