import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zfm: { borderRadius: "14px" },
  zfmLayer: { paddingTop: "18px", marginTop: "18px" },
});
export const sx = {
  zfm: stylex.attrs(styles.zfm).class,
  zfmLayer: stylex.attrs(styles.zfmLayer).class,
};
