import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  layout: {
    display: "grid",
    alignItems: "center",
    maxWidth: "1180px",
    marginInline: "auto",
    position: "relative",
    isolation: "isolate",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
  },
  option: {
    minHeight: "44px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    cursor: "pointer",
  },
});
export const sx = {
  layout: stylex.attrs(styles.layout).class,
  actions: stylex.attrs(styles.actions).class,
  option: stylex.attrs(styles.option).class,
};
