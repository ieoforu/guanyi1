import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  sky: {
    position: "relative",
    isolation: "isolate",
    width: "100%",
    height: "100%",
    color: "#f6d49b",
    textAlign: "center",
  },
  arts: {
    top: "15.5%",
    fontSize: "min(3.5cqw,clamp(11px,1.94cqh,23px))",
    letterSpacing: ".14em",
    gap: "1.5cqh",
  },
  motto: {
    top: "68.1%",
    fontSize: "min(11.6cqw,6.55cqh)",
    gap: "1.45cqh",
    letterSpacing: ".23em",
  },
  line: {
    top: "73.7%",
    fontSize: "clamp(13px,2.1cqh,27px)",
    letterSpacing: ".32em",
  },
  skyEnter: {
    top: "82.7%",
    width: "min(66cqw,44cqh)",
    height: "min(13cqw,8.5cqh)",
    minHeight: "42px",
    display: "grid",
    letterSpacing: ".12em",
  },
  down: {
    top: "94%",
    letterSpacing: ".25em",
    minHeight: "38px",
    color: "#f6d49b",
  },
});
export const sx = {
  sky: stylex.attrs(styles.sky).class,
  arts: stylex.attrs(styles.arts).class,
  motto: stylex.attrs(styles.motto).class,
  line: stylex.attrs(styles.line).class,
  skyEnter: stylex.attrs(styles.skyEnter).class,
  down: stylex.attrs(styles.down).class,
};
