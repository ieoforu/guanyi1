import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ zlazy: { minWidth: "0" } });
export const sx = {
  zlazy: stylex.attrs(styles.zlazy).class,
};
