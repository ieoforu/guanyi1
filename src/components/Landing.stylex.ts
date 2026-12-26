import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  section: { position: "relative", isolation: "isolate", overflow: "hidden" },
  row: { display: "flex", alignItems: "center" },
  link: {
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
    minHeight: "44px",
    cursor: "pointer",
    textDecoration: "none",
    whiteSpace: "nowrap",
  },
  title: {
    fontWeight: 400,
    letterSpacing: ".1em",
    margin: 0,
    lineHeight: 1.32,
  },
});
export const sx = {
  section: stylex.attrs(styles.section).class,
  row: stylex.attrs(styles.row).class,
  link: stylex.attrs(styles.link).class,
  title: stylex.attrs(styles.title).class,
};
