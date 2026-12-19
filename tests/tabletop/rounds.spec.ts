import { test, expect } from '@playwright/test'

test('three locked scores travel to Grove without writing practice progress', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/play.html?source=fixture')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const greedy = 'Apple Pear Lemon Banana Mug Teapot Bottle Glass'
  const optimal = 'Apple Lemon Pear Banana Mug Bottle Teapot Glass'
  const heading = page.getByRole('heading')
  const model = await page.locator('canvas').elementHandle()
  for (const [i, pairs] of [greedy, greedy, optimal].entries()) {
    await expect(button('Submit pairs')).toBeDisabled()
    const tray=page.getByRole('img',{name:/^Round /})
    await expect(tray.locator('i')).toHaveCount(3-i)
    await expect(page.getByTestId('head')).toHaveCount(0)
    await expect(page.getByRole('img', { name: /^Round / })).toHaveAccessibleName(new RegExp('^Round ' + (i + 1) + ' of 3'))
    for (const name of pairs.split(' ')) {
      await page.getByRole('button', { name: new RegExp('^' + name + ',') }).press('Enter')
    }
    await button('Submit pairs').press('Enter')
    await expect(button('Light match')).toBeVisible()
    await expect(tray.locator('i')).toHaveCount(2-i)
    expect(await page.locator('canvas').evaluate((node,original)=>node===original,model)).toBe(true)
    await expect(heading).toHaveCount(0)
    await expect(page.getByRole('slider')).toHaveCount(0)
    if (i === 2) {
      const box = await page.getByTestId('striker').boundingBox()
      if (!box) throw new Error('Missing striker')
      const y = box.y + box.height * .15
      await page.mouse.move(box.x + box.width * .1, y)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * .8, y, { steps: 8 })
      await page.mouse.up()
    } else await button(i ? 'Show result now' : 'Light match').press('Enter')
    await expect(heading).toHaveText(i ? 'Perfect round · 100.0 / 100' : 'Round score · 61.1 / 100')
    if (!i) {
      await button('Compare pairs').click()
      await expect(page.getByRole('region', { name: 'One best arrangement' })).toBeVisible()
      await button('Close comparison').click()
    }
    await button(i === 2 ? 'See Grove' : 'Next box').click()
  }
  await expect(heading).toHaveText('Total · 261.1 / 300')
  const grove = page.getByRole('img',{ name:'Grove holding your three lit matches' })
  await expect(grove).toBeVisible()
  expect(await grove.evaluate(node=>node.tagName)).toBe('CANVAS')
  await expect(button('Review round 2, 100.0 points')).toBeVisible()
  await expect(button('Review round 3, 100.0 points')).toBeVisible()
  await button('Review round 1, 61.1 points').click()
  await expect(page.getByRole('dialog')).toContainText('61.1')
  await page.keyboard.press('Escape')
  await grove.dispatchEvent('webglcontextlost')
  await expect(page.getByTestId('head')).toHaveCount(3)
  await expect(heading).toHaveText('Total · 261.1 / 300')
  await button('Review round 1, 61.1 points').click()
  await expect(page.getByRole('dialog')).toContainText('61.1')
  await button('Close comparison').click()
  await button('Play again').click()
  await expect(button('Submit pairs')).toBeDisabled()
  await expect(page.getByRole('img',{name:/^Round /}).locator('i')).toHaveCount(3)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('losing the box renderer preserves the draft and the strike',async ({page})=>{
  await page.goto('/play.html?source=fixture')
  const cards=page.getByRole('group',{name:'Eight cards'}).getByRole('button')
  await cards.first().press('Enter')
  await cards.nth(1).press('Enter')
  await page.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.getByRole('img',{name:'1 of 4 pairs'})).toBeVisible()
  for (let i=2;i<8;i++) await cards.nth(i).press('Enter')
  await page.getByRole('button',{name:'Submit pairs'}).click()
  await page.getByRole('button',{name:'Light match'}).click()
  await expect(page.getByRole('heading')).toContainText('/ 100')
})
