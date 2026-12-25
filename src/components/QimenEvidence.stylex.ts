import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmEvidence: { borderRadius: "2px", color: "#a99b81" },
  qmEvidenceTabs: { display: "flex", gap: "28px" },
  qmFinding: { display: "grid", gridTemplateColumns: "90px 1fr", gap: "20px" },
  qmCrosscheck: {
    display: "grid",
    gridTemplateColumns: "170px 1fr",
    gap: "35px",
    marginTop: "35px",
  },
  qmPhaseList: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "26px 45px",
  },
  qmRuleItem: { borderRadius: "2px" },
});
export const sx = {
  qmEvidence: stylex.attrs(styles.qmEvidence).class,
  qmEvidenceTabs: stylex.attrs(styles.qmEvidenceTabs).class,
  qmFinding: stylex.attrs(styles.qmFinding).class,
  qmCrosscheck: stylex.attrs(styles.qmCrosscheck).class,
  qmPhaseList: stylex.attrs(styles.qmPhaseList).class,
  qmRuleItem: stylex.attrs(styles.qmRuleItem).class,
};
