import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zfProfileLu: { marginTop: "22px" },
  zfProfilePalaces: {
    color: "#b7a2c6",
    fontSize: "14px",
    lineHeight: "2",
    overflowWrap: "anywhere",
  },
});
export const sx = {
  zfProfileLu: stylex.attrs(styles.zfProfileLu).class,
  zfProfilePalaces: stylex.attrs(styles.zfProfilePalaces).class,
};
