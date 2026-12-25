import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  masthead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: "14px",
  },
  tabs: { display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))" },
  qmModes: {
    display: "flex",
    gap: "6px",
    alignItems: "center",
    justifyContent: "space-between",
  },
  qmCastingPaused: { maxWidth: "760px" },
  qmValidationTools: { paddingTop: "10px", minWidth: "0" },
  qmProfessionalReport: { minWidth: "0" },
});
export const sx = {
  masthead: stylex.attrs(styles.masthead).class,
  tabs: stylex.attrs(styles.tabs).class,
  qmModes: stylex.attrs(styles.qmModes).class,
  qmCastingPaused: stylex.attrs(styles.qmCastingPaused).class,
  qmValidationTools: stylex.attrs(styles.qmValidationTools).class,
  qmProfessionalReport: stylex.attrs(styles.qmProfessionalReport).class,
};
