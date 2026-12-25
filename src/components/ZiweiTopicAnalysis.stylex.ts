import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  ztAnalysis: { marginTop: "28px" },
  ztStructure: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "5px 36px",
  },
  ztBalance: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "36px" },
  ztReasoning: { marginTop: "20px" },
});
export const sx = {
  ztAnalysis: stylex.attrs(styles.ztAnalysis).class,
  ztStructure: stylex.attrs(styles.ztStructure).class,
  ztBalance: stylex.attrs(styles.ztBalance).class,
  ztReasoning: stylex.attrs(styles.ztReasoning).class,
};
