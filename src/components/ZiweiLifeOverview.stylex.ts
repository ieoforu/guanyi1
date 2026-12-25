import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zlife: { marginTop: "28px", overflowWrap: "anywhere", color: "#e6dcea" },
  zlifeKicker: { letterSpacing: ".1em" },
  zlifeLine: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,365px),1fr))",
    gap: "0 22px",
    fontSize: "15px",
  },
  zlifeGrid: { gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "16px" },
});
export const sx = {
  zlife: stylex.attrs(styles.zlife).class,
  zlifeKicker: stylex.attrs(styles.zlifeKicker).class,
  zlifeLine: stylex.attrs(styles.zlifeLine).class,
  zlifeGrid: stylex.attrs(styles.zlifeGrid).class,
};
