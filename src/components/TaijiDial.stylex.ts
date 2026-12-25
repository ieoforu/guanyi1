import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  taijiDial: {
    position: "absolute",
    left: "50%",
    zIndex: "3",
    width: "48px",
    height: "48px",
    display: "grid",
    cursor: "pointer",
    borderRadius: "50%",
  },
  fish: { transformOrigin: "50% 50%" },
});
export const sx = {
  taijiDial: stylex.attrs(styles.taijiDial).class,
  fish: stylex.attrs(styles.fish).class,
};
