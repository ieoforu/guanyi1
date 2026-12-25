import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  kicker: {
    fontFamily: "var(--gy-song)",
    color: "var(--gy-gold)",
    fontSize: "13px",
    letterSpacing: ".1em",
  },
  row: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "0 8px",
    alignItems: "center",
  },
  inline: {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    minHeight: "46px",
    backgroundColor: "transparent",
    color: { default: "var(--gy-gold)", ":hover": "var(--gy-paper)" },
    fontSize: "14px",
    cursor: "pointer",
    padding: 0,
  },
});
export const sx = {
  row: stylex.attrs(styles.row).class,
  kicker: stylex.attrs(styles.kicker).class,
  inline: stylex.attrs(styles.inline).class,
};
