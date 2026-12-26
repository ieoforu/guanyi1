import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  layout: {
    width: "100%",
    maxWidth: "1180px",
    marginInline: "auto",
    display: "grid",
    alignItems: "center",
    position: "relative",
  },
  row: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "2px 12px",
    justifyContent: "space-between",
  },
  action: {
    display: "inline-flex",
    alignItems: "center",
    minHeight: "44px",
    gap: "6px",
    padding: 0,
    cursor: "pointer",
    color: { default: "#ddc596", ":hover": "#fff7e5" },
    backgroundColor: "transparent",
    textDecoration: "none",
    fontSize: "14px",
    fontFamily: "var(--gy-sans)",
  },
  dial: {
    position: "relative",
    isolation: "isolate",
    aspectRatio: "1",
    userSelect: "none",
    justifySelf: "center",
  },
  choice: {
    position: "absolute",
    transform: "translate(-50%, -50%)",
    padding: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
    lineHeight: 1,
    minHeight: "44px",
    minWidth: "44px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "var(--gy-song)",
  },
});

export const sx = {
  layout: stylex.attrs(styles.layout).class,
  row: stylex.attrs(styles.row).class,
  action: stylex.attrs(styles.action).class,
  dial: stylex.attrs(styles.dial).class,
  choice: stylex.attrs(styles.choice).class,
};
