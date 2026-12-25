import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmWitness: { borderRadius: "2px" },
  qmWitnessLinks: { display: "flex", gap: "25px", flexWrap: "wrap" },
});
export const sx = {
  qmWitness: stylex.attrs(styles.qmWitness).class,
  qmWitnessLinks: stylex.attrs(styles.qmWitnessLinks).class,
};
