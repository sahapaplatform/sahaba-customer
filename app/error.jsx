"use client";
export default function Error({ reset }) {
  return (
    <main className="app"><div className="pad" style={{ paddingTop: 48, textAlign: "center" }}>
      <h2>حصل خطأ غير متوقع</h2>
      <p className="mute">Something went wrong</p>
      <button className="btn" style={{ marginTop: 16 }} onClick={() => reset()}>حاول تاني / Try again</button>
    </div></main>
  );
}
