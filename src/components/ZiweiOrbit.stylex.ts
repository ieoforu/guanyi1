import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zwNebula: { position: "absolute", borderRadius: "50%" },
  zwStar: { position: "absolute", borderRadius: "50%", opacity: ".5" },
  zwArmillary: { position: "absolute" },
  zwConstellation: { position: "absolute", width: "100%", height: "100%" },
  zwPolarLabel: {
    position: "absolute",
    left: "53%",
    top: "50%",
    color: "#d5bfda",
    letterSpacing: ".5em",
  },
  zwOrbitCaption: {
    position: "absolute",
    left: "0",
    bottom: "3%",
    width: "100%",
    textAlign: "center",
    fontSize: "12px",
    letterSpacing: ".2em",
    color: "#9b8eaa",
  },
});
export const sx = {
  zwNebula: stylex.attrs(styles.zwNebula).class,
  zwStar: stylex.attrs(styles.zwStar).class,
  zwArmillary: stylex.attrs(styles.zwArmillary).class,
  zwConstellation: stylex.attrs(styles.zwConstellation).class,
  zwPolarLabel: stylex.attrs(styles.zwPolarLabel).class,
  zwOrbitCaption: stylex.attrs(styles.zwOrbitCaption).class,
};
