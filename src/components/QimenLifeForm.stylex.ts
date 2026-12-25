import * as stylex from "@stylexjs/stylex";

const mobile = "@media (max-width: 760px)";

const styles = stylex.create({
  topics: {
    display: "grid",
    gridTemplateColumns: {
      default: "repeat(2, minmax(0, 1fr))",
      [mobile]: "repeat(3, minmax(0, 1fr))",
    },
    gap: { default: "10px", [mobile]: "7px" },
    marginBlock: "18px",
    marginInline: 0,
  },
  days: {
    display: "flex",
    gap: "10px",
    marginTop: "-16px",
  },
  choice: {
    backgroundColor: { default: "transparent", ":hover": "#bc9e5a18" },
    borderColor: { default: "#aa936042", ":hover": "#c6a766" },
    borderStyle: "solid",
    borderWidth: "1px",
    borderRadius: "3px",
    color: { default: "#c4b79e", ":hover": "#efd297" },
    minHeight: "44px",
  },
  topic: {
    paddingBlock: { default: "10px", [mobile]: "6px" },
    paddingInline: { default: "10px", [mobile]: "2px" },
    fontSize: { default: "14px", [mobile]: "13px" },
  },
  selected: {
    backgroundColor: "#bc9e5a18",
    borderColor: "#c6a766",
    color: "#efd297",
  },
  day: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "0%",
    fontSize: "13px",
    padding: "10px",
  },
});

export const sx = {
  topics: stylex.attrs(styles.topics).class,
  days: stylex.attrs(styles.days).class,
  topic: stylex.attrs(styles.choice, styles.topic).class,
  selectedTopic: stylex.attrs(styles.choice, styles.topic, styles.selected)
    .class,
  day: stylex.attrs(styles.choice, styles.day).class,
};
