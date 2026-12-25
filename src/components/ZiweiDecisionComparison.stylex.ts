import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zdc: { minWidth: "0" },
  zdcOptions: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" },
  zdcReview: { marginTop: "26px" },
  zdcQuote: { whiteSpace: "pre-wrap" },
});
export const sx = {
  zdc: stylex.attrs(styles.zdc).class,
  zdcOptions: stylex.attrs(styles.zdcOptions).class,
  zdcReview: stylex.attrs(styles.zdcReview).class,
  zdcQuote: stylex.attrs(styles.zdcQuote).class,
};
