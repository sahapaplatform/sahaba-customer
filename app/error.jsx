"use client";
export default function Error({ reset }) {
  return (
    <main className="app"><div className="pad" style={{ paddingTop: "var(--sp-6)", textAlign: "center" }}>
      <h2>حصل خطأ غير متوقع</h2>
      <p className="mute">Something went wrong</p>
      <button className="btn" style={{ marginTop: "var(--sp-4)" }} onClick={() => reset()}>حاول تاني / Try again</button>
    </div></main>
  );
}
