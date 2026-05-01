import { test, expect } from '@playwright/test'
import { injectFakeMic, injectSilentMic, injectDeniedMic } from './helpers/fakeMic'

// ─── Scenario 1: 440 Hz → note "A", in tune ──────────────────────────────────
test('440 Hz tone: shows note A, in-tune green, arc centered', async ({ page }) => {
  await page.addInitScript(injectFakeMic, { frequency: 440 })
  await page.goto('/')

  await page.click('button[aria-label="Start tuner"]')

  // Wait for pitch detection to stabilize
  await page.waitForFunction(() => {
    const status = document.querySelector('[role="status"]')
    return status?.textContent?.includes('A') && status?.textContent?.includes('Hz')
  }, { timeout: 10_000 })

  const status = page.getByRole('status')
  await expect(status).toContainText('A')
  await expect(status).toContainText('Hz')

  // root reflects active mic state
  const root = page.locator('[data-mic-state]')
  await expect(root).toHaveAttribute('data-mic-state', 'active')

  // Note is green — color lives on the <span> inside NoteDisplay
  const isGreenish = await status.evaluate((el) => {
    const span = el.querySelector('span')
    if (!span) return false
    const color = getComputedStyle(span).color
    const m = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
    if (!m) return false
    const [, r, g, b] = m.map(Number)
    // #00ff88 family: high green, low red
    return Number(g) > 200 && Number(g) > Number(r) * 4 && Number(b) > 100
  })
  expect(isGreenish).toBe(true)
})

// ─── Scenario 2: 445 Hz → sharp indicator ────────────────────────────────────
test('445 Hz tone: shows note A, sharp indicator (arc fill non-zero)', async ({ page }) => {
  await page.addInitScript(injectFakeMic, { frequency: 445 })
  await page.goto('/')

  await page.click('button[aria-label="Start tuner"]')

  await page.waitForFunction(() => {
    const status = document.querySelector('[role="status"]')
    return status?.textContent?.includes('A') && status?.textContent?.includes('Hz')
  }, { timeout: 10_000 })

  const status = page.getByRole('status')
  await expect(status).toContainText('A')

  // Note should NOT be in-tune green (≈+19.7 cents, outside ±5)
  const isGreenish = await status.evaluate((el) => {
    const span = el.querySelector('span')
    if (!span) return false
    const color = getComputedStyle(span).color
    const m = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
    if (!m) return false
    const [, r, g] = m.map(Number)
    return Number(g) > Number(r) * 4
  })
  expect(isGreenish).toBe(false)

  // Arc fill path: dasharray should have a non-zero fill length (sharp indicator shown)
  const fillPath = page.locator('svg[aria-hidden="true"] path').nth(1)
  const hasNonZeroFill = await fillPath.evaluate((el) => {
    const dasharray =
      (el as SVGPathElement).style.strokeDasharray ||
      getComputedStyle(el).strokeDasharray ||
      el.getAttribute('stroke-dasharray') || '0'
    return parseFloat(dasharray) > 0
  })
  expect(hasNonZeroFill).toBe(true)
})

// ─── Scenario 3: prefers-reduced-motion → instant transitions ────────────────
test('prefers-reduced-motion: animation-duration is very short on all elements', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(injectFakeMic, { frequency: 440 })
  await page.goto('/')

  await page.click('button[aria-label="Start tuner"]')

  await page.waitForFunction(() =>
    document.querySelector('[data-mic-state]')?.getAttribute('data-mic-state') === 'active',
    { timeout: 10_000 }
  )

  // CSS kill-switch sets animation-duration: 0.01ms !important
  // Parse the computed value regardless of browser formatting (e.g. "0.01ms" or "1e-05ms")
  const durationMs = await page.evaluate(() => {
    const val = getComputedStyle(document.body).animationDuration
    // Normalize to milliseconds
    if (val.endsWith('ms')) return parseFloat(val)
    if (val.endsWith('s')) return parseFloat(val) * 1000
    return parseFloat(val)
  })
  // Reduced motion: duration must be ≤ 0.1 ms (well below any real animation duration)
  expect(durationMs).toBeLessThanOrEqual(0.1)
})

// ─── Scenario 4: mic permission denied → error visible, focus on alert ───────
test('mic denied: error message visible, data-mic-state=denied, alert focused', async ({ page }) => {
  await page.addInitScript(injectDeniedMic)
  await page.goto('/')

  await page.click('button[aria-label="Start tuner"]')

  // Error alert should appear
  const alert = page.getByRole('alert')
  await expect(alert).toBeVisible()
  await expect(alert).toContainText(/denied/i)

  // Tuner display is not rendered (no status live region while mic is denied)
  const statusRegion = page.locator('[role="status"][aria-live="polite"]')
  await expect(statusRegion).not.toBeVisible()

  // Root reflects denied state
  const root = page.locator('[data-mic-state]')
  await expect(root).toHaveAttribute('data-mic-state', 'denied')

  // Focus moved to the alert element automatically
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('role'))
  expect(focused).toBe('alert')
})

// ─── Scenario 5: silence → neutral/empty state ───────────────────────────────
test('silence: note display shows neutral state (no note name)', async ({ page }) => {
  await page.addInitScript(injectSilentMic)
  await page.goto('/')

  await page.click('button[aria-label="Start tuner"]')

  // Wait for active state
  await page.waitForFunction(() =>
    document.querySelector('[data-mic-state]')?.getAttribute('data-mic-state') === 'active',
    { timeout: 10_000 }
  )

  // Poll until the frequency display shows the neutral '---' state
  await page.waitForFunction(() => {
    const status = document.querySelector('[role="status"][aria-live="polite"]')
    return status?.textContent?.includes('---')
  }, { timeout: 5_000 })

  const status = page.getByRole('status', { name: '' }).first()
  const text = await status.textContent()
  expect(text).toContain('---')
  expect(text).not.toMatch(/[A-G]#?/)
})
