import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zdir: {
    minWidth: "0",
    overflowWrap: "anywhere",
    marginTop: "10px",
    paddingTop: "6px",
  },
});
export const sx = {
  zdir: stylex.attrs(styles.zdir).class,
};
