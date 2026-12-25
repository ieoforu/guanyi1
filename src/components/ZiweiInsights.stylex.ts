import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  section: {
    maxWidth: "880px",
    marginInline: "auto",
    fontSize: "16px",
    lineHeight: "1.9",
  },
  topic: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  rows: {
    display: "grid",
    gridTemplateColumns: {
      default: "1fr",
      "@media (min-width: 760px)": "repeat(2,minmax(0,1fr))",
    },
    gap: "14px",
  },
  insight: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    textAlign: "left",
    minWidth: 0,
    borderRadius: "14px",
    padding: { default: "18px", "@media (min-width: 760px)": "24px" },
  },
  link: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "14px",
    lineHeight: "1.6",
  },
});
export const sx = {
  section: stylex.attrs(styles.section).class,
  topic: stylex.attrs(styles.topic).class,
  rows: stylex.attrs(styles.rows).class,
  insight: stylex.attrs(styles.insight).class,
  link: stylex.attrs(styles.link).class,
};
