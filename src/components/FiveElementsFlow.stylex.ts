import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  fiveFlowArt: {
    position: "relative",
    width: "min(620px,94vw)",
    isolation: "isolate",
  },
  fiveAurora: {
    position: "absolute",
    zIndex: "-1",
    opacity: ".24",
  },
  phaseNodeRim: {
    opacity: ".5",
  },
  phaseNodeAura: {
    opacity: ".1",
  },
  phaseCenter: {
    pointerEvents: "none",
  },
  phaseControls: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
  },
  phaseLegend: {
    display: "flex",
    gap: "22px",
    color: "#909a92",
    fontSize: "10px",
    letterSpacing: "1px",
  },
  phasePause: {
    display: "grid",
    minWidth: "44px",
    minHeight: "44px",
    borderRadius: "50%",
    cursor: "pointer",
  },
  phaseDescription: {
    textAlign: "center",
    minHeight: "78px",
  },
  phaseTouchHint: {
    textAlign: "center",
    fontSize: "10px",
    letterSpacing: "2px",
    color: "#6e7b73",
  },
});
export const sx = {
  fiveFlowArt: stylex.attrs(styles.fiveFlowArt).class,
  fiveAurora: stylex.attrs(styles.fiveAurora).class,
  phaseNodeRim: stylex.attrs(styles.phaseNodeRim).class,
  phaseNodeAura: stylex.attrs(styles.phaseNodeAura).class,
  phaseCenter: stylex.attrs(styles.phaseCenter).class,
  phaseControls: stylex.attrs(styles.phaseControls).class,
  phaseLegend: stylex.attrs(styles.phaseLegend).class,
  phasePause: stylex.attrs(styles.phasePause).class,
  phaseDescription: stylex.attrs(styles.phaseDescription).class,
  phaseTouchHint: stylex.attrs(styles.phaseTouchHint).class,
};
