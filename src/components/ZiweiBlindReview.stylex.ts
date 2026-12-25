import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  blind: { overflowWrap: "anywhere", color: "#dcd1e0" },
});
export const sx = {
  blind: stylex.attrs(styles.blind).class,
};
