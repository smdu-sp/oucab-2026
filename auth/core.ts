import NextAuth from "next-auth";
import { authCoreConfig } from "./core-config";

export const { auth, handlers, signIn, signOut } = NextAuth({
	session: { strategy: "jwt" },
	basePath: "/api/auth-core",
	cookies: { sessionToken: { name: "core.session-token" } },
	...authCoreConfig,
});
