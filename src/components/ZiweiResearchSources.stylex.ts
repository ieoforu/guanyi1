import * as stylex from "@stylexjs/stylex";
const styles = stylex.create({
  zrSources: { marginTop: "30px", paddingTop: "20px", color: "#b7a8c0" },
  zrNote: { fontSize: "13px", color: "#a293ac", lineHeight: "1.9" },
  zrSourceList: { display: "grid", gap: "20px" },
  zrRulesTitle: { fontSize: "22px", fontWeight: "400" },
});
export const sx = {
  zrSources: stylex.attrs(styles.zrSources).class,
  zrNote: stylex.attrs(styles.zrNote).class,
  zrSourceList: stylex.attrs(styles.zrSourceList).class,
  zrRulesTitle: stylex.attrs(styles.zrRulesTitle).class,
};
