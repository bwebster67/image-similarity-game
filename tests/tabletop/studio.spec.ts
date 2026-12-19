import { expect,test } from '@playwright/test'

test('studio renders the printed box and Grove, with keyboard and direct manipulation', async ({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/studio.html')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const surface=page.locator('canvas')
  await expect(button('Close box')).toBeVisible({timeout:15000})
  await expect(surface).toHaveAccessibleName(/Bird/)
  const frame=await surface.boundingBox()
  if(!frame) throw new Error('No 3D canvas')
  const x=frame.width/2
  const y=frame.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y-frame.height*.2,{steps:4})
  await page.mouse.up()
  await expect(button('Open box')).toBeVisible()
  await button('Open box').press('Enter')
  await button('Tilt').press('Enter')
  await expect(button('Overhead')).toBeVisible()
  await button('Previous sleeve').click()
  await expect(surface).toHaveAccessibleName(/Trees/)
  await button('Sunset').click()
  await expect(button('Sunset')).toHaveAttribute('aria-pressed','true')
  await button('Close-up').click()
  await expect(button('Close-up')).toHaveAttribute('aria-pressed','true')
  await button('Grove').click()
  await button('Moonlight').click()
  await expect(surface).toHaveAccessibleName(/Grove/)
  await expect(page.getByText('201.0 / 300')).toBeVisible()
  await button('Angle').click()
  await expect(button('Front')).toBeVisible()
  await button('Front').click()
  await button('Pause').click()
  await expect(button('Resume')).toBeVisible()
  await button('Replay entrance').click()
  await button('Box').click()
  await expect(surface).toHaveAccessibleName(/Trees/)
  await expect(page.getByText('201.0 / 300')).toHaveCount(0)
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true)
  expect(await page.evaluate(()=>localStorage.length)).toBe(0)
  expect(errors).toEqual([])
})

test('studio links to the playable tabletop if WebGL is unavailable', async({page})=>{
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:function(this:HTMLCanvasElement,kind:string){
      if(kind==='webgl2') return null
      return getContext.call(this,kind)
    }})
  })
  await page.goto('/studio.html')
  await expect(page.getByRole('link',{name:'Play the tabletop demo'})).toHaveAttribute('href','/play.html')
})
