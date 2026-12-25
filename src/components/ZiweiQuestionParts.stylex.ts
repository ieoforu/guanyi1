import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zqp: { minWidth: "0" },
  zqpQuote: { whiteSpace: "pre-wrap" },
});
export const sx = {
  zqp: stylex.attrs(styles.zqp).class,
  zqpQuote: stylex.attrs(styles.zqpQuote).class,
};
