import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zr: { marginTop: "28px" },
  zrOverline: { fontSize: "13px", color: "#ae91c0", letterSpacing: ".12em" },
  zrFields: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "18px 24px",
    marginBottom: "22px",
  },
  zrActions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "16px",
    marginTop: "20px",
  },
  zrLunar: {
    display: "grid",
    gridTemplateColumns: "1.3fr 1fr 1fr",
    gap: "9px",
  },
  zrCheck: { alignItems: "center", gap: "8px" },
  zrIdentities: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "28px",
  },
  zrPair: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "32px",
    marginTop: "22px",
  },
});
export const sx = {
  zr: stylex.attrs(styles.zr).class,
  zrOverline: stylex.attrs(styles.zrOverline).class,
  zrFields: stylex.attrs(styles.zrFields).class,
  zrActions: stylex.attrs(styles.zrActions).class,
  zrLunar: stylex.attrs(styles.zrLunar).class,
  zrCheck: stylex.attrs(styles.zrCheck).class,
  zrIdentities: stylex.attrs(styles.zrIdentities).class,
  zrPair: stylex.attrs(styles.zrPair).class,
};
