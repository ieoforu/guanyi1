import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  ztrs: {
    minWidth: "0",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "10px 20px",
    marginTop: "16px",
  },
});
export const sx = {
  ztrs: stylex.attrs(styles.ztrs).class,
};
