import Logo from '../common/Logo.jsx';

// Shown instead of auth/dashboard when Supabase env vars are missing — the app never fakes a backend.
export default function SetupNotice() {
  return (
    <div className="nf-center-screen">
      <div className="nf-card nf-card--pad" style={{ maxWidth: 560, textAlign: 'start' }}>
        <Logo />
        <h1 style={{ fontSize: 22, marginTop: 20 }}>Connect your Supabase project</h1>
        <p className="nf-muted nf-mt-8">This screen needs the backend. Create <code>.env.local</code> next to <code>package.json</code> and restart <code>npm run dev</code>:</p>
        <pre className="nf-card--inner nf-mono nf-mt-16" style={{ fontSize: 12.5, overflow: 'auto' }}>{`VITE_SUPABASE_URL=https://YOUR-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}</pre>
        <p className="nf-muted nf-mt-16">Then run the SQL files in <code>supabase/migrations</code>. Full steps are in <code>SETUP.md</code>.</p>
      </div>
    </div>
  );
}
