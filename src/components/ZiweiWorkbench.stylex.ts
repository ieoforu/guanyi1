import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zwPage: {
    color: "#ece5f0",
    fontSize: "16px",
    lineHeight: "1.9",
  },
  zwHero: {
    maxWidth: "1440px",
    minHeight: "min(900px,100svh)",
    position: "relative",
    display: "grid",
    gridTemplateColumns: ".9fr 1.1fr",
    alignItems: "center",
    isolation: "isolate",
  },
  zwHeroCopy: {
    zIndex: "1",
  },
  zwEyebrow: {
    fontSize: "11px",
    letterSpacing: ".23em",
    color: "#a68bb7",
  },
  zwLead: {
    letterSpacing: ".18em",
    minHeight: "30px",
  },
  zwHeroDescription: {
    color: "#9e90a8",
    fontSize: "14px",
  },
  zwHeroArt: {
    justifySelf: "center",
  },
  zwEnter: {
    display: "inline-flex",
    alignItems: "center",
    gap: "30px",
    borderRadius: "28px",
    minHeight: "48px",
    cursor: "pointer",
    marginTop: "32px",
  },
  zwHeroFootnote: {
    fontSize: "10px",
    color: "#7f6c8d",
    letterSpacing: ".14em",
  },
  zwScroll: {
    position: "absolute",
    left: "50%",
    bottom: "25px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    cursor: "pointer",
    letterSpacing: ".2em",
  },
});
export const sx = {
  zwPage: stylex.attrs(styles.zwPage).class,
  zwHero: stylex.attrs(styles.zwHero).class,
  zwHeroCopy: stylex.attrs(styles.zwHeroCopy).class,
  zwEyebrow: stylex.attrs(styles.zwEyebrow).class,
  zwLead: stylex.attrs(styles.zwLead).class,
  zwHeroDescription: stylex.attrs(styles.zwHeroDescription).class,
  zwHeroArt: stylex.attrs(styles.zwHeroArt).class,
  zwEnter: stylex.attrs(styles.zwEnter).class,
  zwHeroFootnote: stylex.attrs(styles.zwHeroFootnote).class,
  zwScroll: stylex.attrs(styles.zwScroll).class,
};
