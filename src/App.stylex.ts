import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  deskTrigger: {
    borderRadius: "30px",
    color: "#edcf9b",
    letterSpacing: ".12em",
    whiteSpace: "nowrap",
    cursor: "pointer",
  },
});
export const sx = {
  deskTrigger: stylex.attrs(styles.deskTrigger).class,
};
