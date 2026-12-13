/** Shown on account pages while the app checks whether someone is signed in. */
export function AuthLoading() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-slate-500" role="status">
      Loading your account...
    </div>
  );
}
