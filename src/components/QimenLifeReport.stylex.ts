import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  lifeReport: {
    fontSize: "15px",
    lineHeight: "2",
    color: "#c2b8a4",
    overflowWrap: "anywhere",
  },
  positions: { display: "flex", flexWrap: "wrap", gap: "0 18px" },
  lead: {
    fontSize: "clamp(19px,2vw,24px)",
    maxWidth: "38em",
    lineHeight: "1.9",
  },
  columns: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8%" },
});
export const sx = {
  lifeReport: stylex.attrs(styles.lifeReport).class,
  positions: stylex.attrs(styles.positions).class,
  lead: stylex.attrs(styles.lead).class,
  columns: stylex.attrs(styles.columns).class,
};
