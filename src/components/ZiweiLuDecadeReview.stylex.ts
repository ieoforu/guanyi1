import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zld: { marginTop: "25px" } });
export const sx = {
  zld: stylex.attrs(styles.zld).class,
};
