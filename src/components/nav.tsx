import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { Role } from "@prisma/client";

export async function Nav() {
  const session = await auth();

  return (
    <header className="border-b border-orange-100 bg-white/90 backdrop-blur sticky top-0 z-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-xl font-bold text-orange-600">
          Cravora
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          {session?.user ? (
            <>
              <span className="text-gray-600">{session.user.name}</span>
              {session.user.role === Role.STUDENT && (
                <>
                  <Link href="/" className="hover:text-orange-600">Restaurants</Link>
                  <Link href="/orders" className="hover:text-orange-600">My Orders</Link>
                </>
              )}
              {session.user.role === Role.RESTAURANT && (
                <Link href="/dashboard" className="hover:text-orange-600">Dashboard</Link>
              )}
              {session.user.role === Role.ADMIN && (
                <Link href="/admin" className="hover:text-orange-600">Admin</Link>
              )}
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <button type="submit" className="rounded-lg bg-gray-100 px-3 py-1 hover:bg-gray-200">
                  Logout
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-orange-600">Login</Link>
              <Link href="/register" className="rounded-lg bg-orange-600 px-3 py-1 text-white hover:bg-orange-700">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
