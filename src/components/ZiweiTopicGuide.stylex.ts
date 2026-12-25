import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zguide: { color: "#dfd3e4", overflowWrap: "anywhere" },
  order: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,240px),1fr))",
    gap: "10px 24px",
  },
  links: { gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: "12px" },
  group: { display: "grid" },
});
export const sx = {
  zguide: stylex.attrs(styles.zguide).class,
  order: stylex.attrs(styles.order).class,
  links: stylex.attrs(styles.links).class,
  group: stylex.attrs(styles.group).class,
};
