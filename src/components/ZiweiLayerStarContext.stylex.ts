import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zlsc: { minWidth: "0", borderRadius: "5px" } });
export const sx = {
  zlsc: stylex.attrs(styles.zlsc).class,
};
