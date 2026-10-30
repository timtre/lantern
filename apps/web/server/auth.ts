import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@lantern/db";
import {
  getServerSession,
  type DefaultSession,
  type NextAuthOptions,
} from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { env } from "@/env";

// Add the user id to the session type.
declare module "next-auth" {
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}

export const authOptions: NextAuthOptions = {
  // The adapter is typed for the old @prisma/client; ours comes from generated/.
  adapter: PrismaAdapter(prisma as never),
  providers: [
    GitHubProvider({
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    // Database sessions don't include the user id by default.
    session: ({ session, user }) => ({
      ...session,
      user: { ...session.user, id: user.id },
    }),
  },
};

export const getServerAuthSession = () => getServerSession(authOptions);
