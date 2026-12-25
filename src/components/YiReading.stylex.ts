import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  book: {
    position: "relative",
    isolation: "isolate",
    minHeight: "100svh",
    color: "#e5eee9",
    overflowWrap: "anywhere",
  },
  front: {
    position: "relative",
    isolation: "isolate",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  row: { display: "flex", alignItems: "center" },
  spread: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  action: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    minHeight: "44px",
  },
  list: { display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))" },
  paths: { display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))" },
  columns: {
    display: "grid",
    gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)",
    gap: "8%",
    alignItems: "start",
  },
  pair: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "7%",
  },
  positions: {
    display: "grid",
    gridTemplateColumns: "repeat(6,minmax(0,1fr))",
  },
  quiet: { color: "#9bb5af", fontSize: "14px", lineHeight: "1.9" },
  kicker: { color: "#8dd9c7", letterSpacing: ".19em", fontSize: "13px" },
});
export const sx = {
  book: stylex.attrs(styles.book).class,
  front: stylex.attrs(styles.front).class,
  row: stylex.attrs(styles.row).class,
  spread: stylex.attrs(styles.spread).class,
  action: stylex.attrs(styles.action).class,
  list: stylex.attrs(styles.list).class,
  paths: stylex.attrs(styles.paths).class,
  columns: stylex.attrs(styles.columns).class,
  pair: stylex.attrs(styles.pair).class,
  positions: stylex.attrs(styles.positions).class,
  quiet: stylex.attrs(styles.quiet).class,
  kicker: stylex.attrs(styles.kicker).class,
};
