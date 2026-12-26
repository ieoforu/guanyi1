import * as stylex from "@stylexjs/stylex";

const mobile = "@media (max-width: 760px)";

const styles = stylex.create({
  layout: {
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr) minmax(0, 1.25fr)",
      [mobile]: "minmax(0,1fr)",
    },
    gap: { default: "8%", [mobile]: "0" },
    alignItems: "start",
  },
  carry: { minHeight: "44px", fontSize: "15px", color: "#e4c285" },
  question: { color: "#e4c285", paddingBottom: "12px" },
  decision: {
    paddingBlock: "14px",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: "#d8b67538",
  },
  fact: { width: "100%", minHeight: "44px" },
  options: { display: "grid", gap: "14px", paddingBottom: "16px" },
  primary: {
    width: "100%",
    minHeight: "54px",
    paddingInline: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundImage: "linear-gradient(109deg,#efd8aa,#ddba7e)",
    color: "#21180c",
    borderRadius: "3px",
    letterSpacing: "0.06em",
    fontSize: "16px",
    fontWeight: 500,
    cursor: "pointer",
    filter: { default: "none", ":hover": "brightness(1.06)" },
    opacity: { default: 1, ":disabled": 0.55 },
  },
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
    marginBlock: "10px",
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
  layout: stylex.attrs(styles.layout).class,
  primary: stylex.attrs(styles.primary).class,
  decision: stylex.attrs(styles.decision).class,
  question: stylex.attrs(styles.question).class,
  carry: stylex.attrs(styles.carry).class,
  fact: stylex.attrs(styles.fact).class,
  options: stylex.attrs(styles.options).class,
  topics: stylex.attrs(styles.topics).class,
  days: stylex.attrs(styles.days).class,
  topic: stylex.attrs(styles.choice, styles.topic).class,
  selectedTopic: stylex.attrs(styles.choice, styles.topic, styles.selected)
    .class,
  day: stylex.attrs(styles.choice, styles.day).class,
};
