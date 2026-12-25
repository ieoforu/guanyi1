import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  qmModern: { color: "#a99b81", minWidth: "0" },
  qmModernRoles: {
    display: "grid",
    gridTemplateColumns: "repeat(3,minmax(0,1fr))",
    gap: "12px",
  },
  qmModernDetails: { marginTop: "24px", paddingTop: "18px" },
  qmModernTags: { display: "flex", gap: "8px", flexWrap: "wrap" },
  qmModernDigest: { marginTop: "12px" },
  qmModernConflict: { marginTop: "18px" },
});
export const sx = {
  qmModern: stylex.attrs(styles.qmModern).class,
  qmModernRoles: stylex.attrs(styles.qmModernRoles).class,
  qmModernDetails: stylex.attrs(styles.qmModernDetails).class,
  qmModernTags: stylex.attrs(styles.qmModernTags).class,
  qmModernDigest: stylex.attrs(styles.qmModernDigest).class,
  qmModernConflict: stylex.attrs(styles.qmModernConflict).class,
};
