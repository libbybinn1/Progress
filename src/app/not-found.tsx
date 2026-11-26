// Hebrew 404. DECISION: no link into /provider — this page can also render for portal paths,
// and a client must never be routed to provider screens.
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <p className="text-5xl font-extrabold text-primary">404</p>
      <h1 className="text-xl font-bold text-slate-900">הדף לא נמצא</h1>
      <p className="text-sm text-muted-foreground">ייתכן שהקישור שגוי או שהדף הוסר.</p>
    </main>
  );
}
