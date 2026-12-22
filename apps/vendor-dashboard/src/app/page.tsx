import { Button } from '@threadstack/ui';

import { env } from '../lib/env';

export default function VendorDashboardHome(): React.JSX.Element {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">Threadstack</p>
      <h1 className="text-4xl font-semibold tracking-tight">Vendor dashboard foundation</h1>
      <p className="max-w-xl text-slate-600">
        Tenant membership, products, inventory, and orders are intentionally deferred.
      </p>
      <p className="text-sm text-slate-500">Commerce API: {env.NEXT_PUBLIC_COMMERCE_API_URL}</p>
      <div>
        <Button type="button" variant="outline">
          Platform-managed access
        </Button>
      </div>
    </main>
  );
}
