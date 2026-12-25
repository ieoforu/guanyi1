import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  ztb: { paddingTop: "22px", minWidth: "0" },
  ztbGroups: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px 28px",
    marginTop: "22px",
  },
  ztbReading: { marginTop: "26px" },
});
export const sx = {
  ztb: stylex.attrs(styles.ztb).class,
  ztbGroups: stylex.attrs(styles.ztbGroups).class,
  ztbReading: stylex.attrs(styles.ztbReading).class,
};
