import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  laterArt: {
    position: "relative",
    width: "min(640px,96vw)",
    isolation: "isolate",
  },
  laterAura: { position: "absolute", opacity: ".1" },
  laterNodeGlow: { opacity: "0" },
  laterNodeBorder: { opacity: ".35" },
  laterSteps: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
  },
});
export const sx = {
  laterArt: stylex.attrs(styles.laterArt).class,
  laterAura: stylex.attrs(styles.laterAura).class,
  laterNodeGlow: stylex.attrs(styles.laterNodeGlow).class,
  laterNodeBorder: stylex.attrs(styles.laterNodeBorder).class,
  laterSteps: stylex.attrs(styles.laterSteps).class,
};
