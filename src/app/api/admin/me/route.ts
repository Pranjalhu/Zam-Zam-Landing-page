import { cookies } from 'next/headers';
import { json } from '@/lib/http';
import { COOKIE, checkToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export async function GET() {
  return json({ loggedIn: checkToken((await cookies()).get(COOKIE)?.value) });
}
