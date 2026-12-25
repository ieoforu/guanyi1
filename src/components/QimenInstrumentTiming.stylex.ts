import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({ qmInstrumentTiming: { minWidth: "0" } });
export const sx = {
  qmInstrumentTiming: stylex.attrs(styles.qmInstrumentTiming).class,
};
