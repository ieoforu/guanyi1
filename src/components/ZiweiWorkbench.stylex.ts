import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  page: {
    color: "#eeeaf5",
    backgroundColor: "#09080e",
    fontSize: "16px",
    lineHeight: "1.8",
    minHeight: "100svh",
    isolation: "isolate",
    overflow: "clip",
  },
  intro: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    isolation: "isolate",
  },
  copy: { position: "relative", zIndex: 1 },
  eyebrow: {
    fontSize: "13px",
    color: "#e6c28f",
    letterSpacing: ".16em",
    margin: 0,
  },
  lead: {
    fontSize: { default: "15px", "@media (min-width: 700px)": "17px" },
    color: "#d1c9de",
    margin: 0,
  },
});
export const sx = {
  page: stylex.attrs(styles.page).class,
  intro: stylex.attrs(styles.intro).class,
  copy: stylex.attrs(styles.copy).class,
  eyebrow: stylex.attrs(styles.eyebrow).class,
  lead: stylex.attrs(styles.lead).class,
};
