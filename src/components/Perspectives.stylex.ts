import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  frame: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px 24px",
    textAlign: "left",
    minWidth: 0,
  },
  caption: {
    fontSize: "13px",
    lineHeight: 1.8,
    letterSpacing: ".11em",
    color: "var(--gy-gold)",
  },
  links: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: "22px",
  },
  action: {
    minHeight: "44px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "start",
    columnGap: "7px",
    backgroundColor: "transparent",
    cursor: "pointer",
  },
});
export const sx = {
  frame: stylex.attrs(styles.frame).class,
  caption: stylex.attrs(styles.caption).class,
  links: stylex.attrs(styles.links).class,
  action: stylex.attrs(styles.action).class,
};
