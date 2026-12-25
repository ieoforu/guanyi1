import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zer: { minWidth: "0" },
  zerFields: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 22px" },
  zerQuote: { whiteSpace: "pre-wrap" },
});
export const sx = {
  zer: stylex.attrs(styles.zer).class,
  zerFields: stylex.attrs(styles.zerFields).class,
  zerQuote: stylex.attrs(styles.zerQuote).class,
};
