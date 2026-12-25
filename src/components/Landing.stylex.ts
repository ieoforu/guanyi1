import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  accountLinks: {
    display: "flex",
    alignItems: "center",
    gap: "clamp(12px, 2vw, 32px)",
  },
  desk: {
    minHeight: "44px",
    whiteSpace: "nowrap",
  },
});
export const sx = {
  accountLinks: stylex.attrs(styles.accountLinks).class,
  desk: stylex.attrs(styles.desk).class,
};
