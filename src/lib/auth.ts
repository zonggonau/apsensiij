import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";

// Validate NEXTAUTH_SECRET
if (!process.env.NEXTAUTH_SECRET) {
  throw new Error(
    "NEXTAUTH_SECRET is not set. Please add it to your .env file.\n" +
    "Generate a secure secret with: openssl rand -base64 32\n" +
    "Or run: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\""
  );
}

if (process.env.NEXTAUTH_SECRET.length < 32) {
  throw new Error(
    "NEXTAUTH_SECRET must be at least 32 characters long for security.\n" +
    "Generate a secure secret with: openssl rand -base64 32"
  );
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;

        if (!credentials?.email || !credentials?.password) return null;
        if (!adminEmail || !adminPassword) return null;

        const isValid =
          credentials.email.toLowerCase() === adminEmail.toLowerCase() &&
          credentials.password === adminPassword;

        if (!isValid) return null;

        return {
          id: "admin",
          email: adminEmail,
          name: "Administrator",
        } as any;
      },
    }),
  ],
  pages: {
    signIn: "/signin",
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      // After sign in, always redirect to /admin
      if (url === baseUrl || url === `${baseUrl}/`) {
        return `${baseUrl}/admin`;
      }
      // If callbackUrl is set, use it
      if (url.startsWith(baseUrl)) {
        return url;
      }
      // Default to /admin
      return `${baseUrl}/admin`;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.email = user.email;
        token.name = user.name;
        token.role = "admin";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        (session.user as any).role = (token as any).role ?? "admin";
      }
      return session;
    },
  },
};
