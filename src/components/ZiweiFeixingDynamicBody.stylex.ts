import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zfbDynamic: { marginTop: "22px" },
  zfbControls: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "12px",
  },
});
export const sx = {
  zfbDynamic: stylex.attrs(styles.zfbDynamic).class,
  zfbControls: stylex.attrs(styles.zfbControls).class,
};
