export function SetupNotice() {
  return (
    <div className="rounded-2xl border border-highlight/50 bg-white p-6 text-sm shadow-sm">
      <h1 className="text-lg font-extrabold">Connect Supabase to enable the admin</h1>
      <p className="mt-2 text-muted">The website is running on its built-in content. To edit it here:</p>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5">
        <li>Create a Supabase project and run <code className="rounded bg-beige px-1">supabase/migrations/…_cms.sql</code> in its SQL editor.</li>
        <li>Set <code className="rounded bg-beige px-1">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="rounded bg-beige px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.</li>
        <li>Rebuild and restart once (<code className="rounded bg-beige px-1">npm run build &amp;&amp; npm start</code>).</li>
      </ol>
      <p className="mt-3 text-muted">Full steps are in the project README.</p>
    </div>
  );
}
