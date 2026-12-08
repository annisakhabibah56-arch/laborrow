import { PublicNav, Footer } from '@/components/layout';
import { Home } from '@/components/views';
import { profile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await profile();
  return (
    <>
      <PublicNav user={user} />
      <Home />
      <Footer />
    </>
  );
}