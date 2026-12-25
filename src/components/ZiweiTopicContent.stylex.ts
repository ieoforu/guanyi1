import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zgVerify: { textAlign: "left" },
  zpNote: { fontSize: "13px" },
  zpTopicFacts: { display: "flex", flexWrap: "wrap", gap: "12px 30px" },
  zpLayers: {
    display: "grid",
    gridTemplateColumns: "repeat(3,1fr)",
    gap: "25px",
  },
});
export const sx = {
  zgVerify: stylex.attrs(styles.zgVerify).class,
  zpNote: stylex.attrs(styles.zpNote).class,
  zpTopicFacts: stylex.attrs(styles.zpTopicFacts).class,
  zpLayers: stylex.attrs(styles.zpLayers).class,
};
