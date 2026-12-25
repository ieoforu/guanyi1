import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmModes: { display: "flex", gap: "6px" },
  qmCastingPaused: { maxWidth: "760px" },
  qmValidationTools: { paddingTop: "10px", minWidth: "0" },
  qmProfessionalReport: { minWidth: "0" },
});
export const sx = {
  qmModes: stylex.attrs(styles.qmModes).class,
  qmCastingPaused: stylex.attrs(styles.qmCastingPaused).class,
  qmValidationTools: stylex.attrs(styles.qmValidationTools).class,
  qmProfessionalReport: stylex.attrs(styles.qmProfessionalReport).class,
};
