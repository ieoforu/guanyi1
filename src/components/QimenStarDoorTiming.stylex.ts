import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmStarDoorTiming: { minWidth: "0" } });
export const sx = {
  qmStarDoorTiming: stylex.attrs(styles.qmStarDoorTiming).class,
};
