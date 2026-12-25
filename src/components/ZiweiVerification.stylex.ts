import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zverify: {
    overflowWrap: "anywhere",
    lineHeight: "1.85",
    fontSize: "15px",
    color: "#e4d8e7",
  },
  stats: { gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: "10px" },
});
export const sx = {
  zverify: stylex.attrs(styles.zverify).class,
  stats: stylex.attrs(styles.stats).class,
};
