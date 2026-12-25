import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zsReading: { marginTop: "28px" } });
export const sx = {
  zsReading: stylex.attrs(styles.zsReading).class,
};
