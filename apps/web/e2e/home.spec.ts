import { randomUUID } from "node:crypto";
import { prisma } from "@lantern/db";
import { expect, test } from "@playwright/test";

const email = `e2e-${randomUUID()}@example.com`;

test.afterAll(async () => {
  // The session goes with the user (cascade).
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

test("a signed-out visitor sees the sign-in link", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("link", { name: "Sign in with GitHub" }),
  ).toBeVisible();
});

test("a signed-in user sees their name and the upload form", async ({
  page,
  context,
}) => {
  // Skip GitHub: NextAuth uses database sessions, so a Session row plus
  // its token in the cookie is a real login.
  const sessionToken = randomUUID();
  await prisma.user.create({
    data: {
      name: "E2E User",
      email,
      sessions: {
        create: { sessionToken, expires: new Date(Date.now() + 60 * 60_000) },
      },
    },
  });
  await context.addCookies([
    {
      name: "next-auth.session-token",
      value: sessionToken,
      url: test.info().project.use.baseURL!,
    },
  ]);

  await page.goto("/");

  await expect(page.getByText("Logged in as E2E User")).toBeVisible();
  await expect(page.getByRole("button", { name: "Upload" })).toBeVisible();
});
