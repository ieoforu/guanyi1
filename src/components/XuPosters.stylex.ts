import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  chapter: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
    textAlign: "center",
    boxSizing: "border-box",
    fontFamily: "var(--gy-song)",
    color: "#ede3d3",
  },
  stage: {
    position: "relative",
    isolation: "isolate",
    flexShrink: 0,
  },
  choices: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    position: "relative",
    flexWrap: "wrap",
  },
  action: {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    minWidth: "44px",
    minHeight: "44px",
    gap: "12px",
    cursor: "pointer",
    backgroundColor: "transparent",
    textDecoration: "none",
    borderWidth: 0,
    padding: 0,
    position: "relative",
    color: {
      default: "#c7bcc3",
      ":hover": "#fff5df",
      ":focus-visible": "#fff5df",
    },
    fontFamily: "var(--gy-song)",
  },
});
export const sx = {
  chapter: stylex.attrs(styles.chapter).class,
  stage: stylex.attrs(styles.stage).class,
  choices: stylex.attrs(styles.choices).class,
  action: stylex.attrs(styles.action).class,
};
