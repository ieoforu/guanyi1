import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zSky: {
    position: "relative",
    width: "100%",
    aspectRatio: "1.06",
    isolation: "isolate",
  },
  zSkyAura: { position: "absolute", zIndex: "-1" },
  zSkyCanvas: { position: "absolute" },
  zSkyHeading: {
    position: "absolute",
    top: "3%",
    left: "0",
    width: "100%",
    textAlign: "center",
    pointerEvents: "none",
  },
  zFilmControls: { display: "flex", gap: "5px" },
  zFilmTrack: {
    position: "absolute",
    bottom: "3%",
    left: "12%",
    right: "12%",
    height: "1px",
  },
  zSkyPoster: { position: "absolute" },
});
export const sx = {
  zSky: stylex.attrs(styles.zSky).class,
  zSkyAura: stylex.attrs(styles.zSkyAura).class,
  zSkyCanvas: stylex.attrs(styles.zSkyCanvas).class,
  zSkyHeading: stylex.attrs(styles.zSkyHeading).class,
  zFilmControls: stylex.attrs(styles.zFilmControls).class,
  zFilmTrack: stylex.attrs(styles.zFilmTrack).class,
  zSkyPoster: stylex.attrs(styles.zSkyPoster).class,
};
