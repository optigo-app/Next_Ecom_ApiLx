import styles from "../../MobileCatalog.module.css";

// Keep image geometry stable while mobile browser chrome expands and collapses.
const heroHeight = "min(100vw, 52svh, 560px)";

export function DetailFrame({ children }) {
  return <div className={styles.detailMain} style={{ position: "relative", isolation: "isolate", paddingTop: heroHeight }}>{children}</div>;
}

export function DetailHero({ children }) {
  return (
    <div className={styles.hero} style={{ position: "fixed", top: 56, left: "50%", transform: "translateX(-50%)", width: "min(100%, 900px)", height: heroHeight, zIndex: 0, overflow: "hidden" }}>
      {children}
    </div>
  );
}

export function DetailContent({ children }) {
  return (
    <div className={styles.detailBody} style={{ position: "relative", zIndex: 1, marginTop: -18, borderRadius: "22px 22px 0 0", background: "#fff", boxShadow: "0 -6px 22px rgb(44 35 48 / 7%)" }}>
      {children}
    </div>
  );
}
