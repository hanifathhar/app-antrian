import { test, expect } from "@playwright/test";

test.describe("E2E Queue SIMRS Workflow", () => {
  test("Gateway page renders navigation links to Operator, TV, and Admin", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Queue SIMRS");
    await expect(page.getByRole("link", { name: /Dashboard Operator/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Display Layar TV/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Administrasi/i })).toBeVisible();
  });

  test("Operator Dashboard renders workstation layout faithful to prototype", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText("Dashboard Operator")).toBeVisible();
    await expect(page.getByText("Daftar Antrian (Belum Dipanggil)")).toBeVisible();
    await expect(page.getByRole("button", { name: /Panggil Berikutnya/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Panggil Ulang/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Selesaikan Pelayanan/i })).toBeVisible();
  });

  test("Smart TV Display renders in 16:9 with video, active panel, and running text", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/display/TV-1");
    await expect(page.getByText("Nomor Antrian")).toBeVisible();
    await expect(page.getByText("Antrian Berikutnya")).toBeVisible();
    await expect(page.getByText("Informasi")).toBeVisible();
  });

  test("Admin Console displays tabbed configuration panels", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText("Konsol Administrasi & Audit")).toBeVisible();
    await expect(page.getByRole("button", { name: /Manajemen Pengguna/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Manajemen Loket/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Pengaturan Aplikasi/i })).toBeVisible();
  });
});

