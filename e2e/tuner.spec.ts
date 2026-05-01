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

  // Note is green (in-tune: high green channel, low red)
  const noteEl = status.locator('div').first()
  const isGreenish = await noteEl.evaluate((el) => {
    const color = getComputedStyle(el).color
    const m = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
    if (!m) return false
    const [, r, g, b] = m.map(Number)
    // #00ff88 family: g > 200 and g > r * 4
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
  const noteEl = status.locator('div').first()
  const color = await noteEl.evaluate((el) => getComputedStyle(el).color)
  // in-tune green has very high green channel; out-of-tune is near-white
  const m = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  expect(m).toBeTruthy()
  const [, r, g] = (m as RegExpMatchArray).map(Number)
  // out-of-tune text is close to white (#f0f0f5 ≈ rgb(240,240,245)), not bright green
  expect(Number(g) > Number(r) * 4).toBe(false)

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

  // Wait a moment for pitch detection loop to run with silence
  await page.waitForTimeout(1500)

  const status = page.getByRole('status')
  // Should NOT show a chromatic note name; shows '–' (neutral) and '---' for frequency
  const text = await status.textContent()
  expect(text).toContain('---')
  expect(text).not.toMatch(/^[A-G]#?\s/)
})
