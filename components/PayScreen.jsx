"use client";
// Full-screen branded waiting screen for the payment hand-offs (to the payment page, back from it).
export default function PayScreen({ title, sub, secure, brand }) {
  return (
    <div className="payscr" role="status" aria-live="polite">
      <div className="payscr-in">
        <div className="payscr-ring"><span className="logo-tile"><img src="/logo-tile.png" alt={brand || ""} width="46" height="46" /></span></div>
        <h1>{title}</h1>
        <p>{sub}</p>
        {secure ? <div className="payscr-sec">🔒 {secure}</div> : null}
      </div>
    </div>
  );
}
