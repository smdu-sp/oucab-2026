import NextAuth from 'next-auth';
import { authAiuacpConfig } from './aiuacp-config';

export const { auth, handlers, signIn, signOut, unstable_update } = NextAuth({
	session: { strategy: 'jwt' },
	basePath: '/api/auth-aiuacp',
	cookies: { sessionToken: { name: 'aiuacp.session-token' } },
	...authAiuacpConfig,
});
