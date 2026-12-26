import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  prompt: { fontSize: "16px", color: "var(--gy-paper)", lineHeight: 1.8 },
  fact: { fontSize: "13px", color: "var(--gy-quiet)", lineHeight: 1.75 },
  ages: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,88px),1fr))",
    gap: "7px",
  },
  age: {
    borderRadius: "7px",
    minHeight: "44px",
    fontSize: "14px",
    padding: "6px 5px",
    border: "1px solid var(--gy-rule)",
    backgroundColor: {
      default: "transparent",
      '[aria-pressed="true"]': "#493950",
    },
    color: { default: "#d2c5dc", '[aria-pressed="true"]': "#fff2cc" },
    cursor: "pointer",
  },
  steps: {
    display: "grid",
    gap: "3px",
    gridTemplateColumns: "repeat(4,minmax(0,1fr))",
  },
  expand: {
    cursor: "pointer",
    paddingBlock: "12px",
    color: "#dcc6e9",
    fontSize: "15px",
  },
});
export const sx = {
  prompt: stylex.attrs(styles.prompt).class,
  fact: stylex.attrs(styles.fact).class,
  ages: stylex.attrs(styles.ages).class,
  age: stylex.attrs(styles.age).class,
  steps: stylex.attrs(styles.steps).class,
  expand: stylex.attrs(styles.expand).class,
};
