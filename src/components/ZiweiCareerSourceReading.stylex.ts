import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zcSensitivity: { marginTop: "20px" } });
export const sx = {
  zcSensitivity: stylex.attrs(styles.zcSensitivity).class,
};
