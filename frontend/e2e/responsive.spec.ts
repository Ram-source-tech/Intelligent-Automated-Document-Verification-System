import { expect,test } from '@playwright/test'

const viewports=[320,360,375,390,414,430,768,820,1024,1280,1366,1440,1920]

test('primary screens fit the requested viewport widths',async({page})=>{
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url())
  const data=url.pathname.endsWith('/stats')
   ?{documents:0,conversations:0,chunks:0,storage_bytes:0}
   :url.pathname.endsWith('/health')
    ?{status:'ok',service:'DocuMind API'}
    :url.pathname.endsWith('/config')
     ?{ollama_enabled:false,model:null}
     :[]
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)})
 })
 for(const path of ['/','/documents','/chat','/settings']){
  await page.goto(path)
  await expect(page.locator('.page-content')).toBeVisible()
  for(const width of viewports){
   await page.setViewportSize({width,height:900})
   const pageWidth=await page.evaluate(()=>document.documentElement.scrollWidth)
   expect(pageWidth,`horizontal overflow at ${width}px on ${path}`).toBeLessThanOrEqual(width)
   const mobileNav=page.locator('.mobile-nav')
   if(width<=800)await expect(mobileNav).toBeVisible()
   else await expect(mobileNav).toBeHidden()
  }
 }
})

test('mobile navigation and source drawer remain reachable',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.route('**/api/**',route=>route.fulfill({status:200,contentType:'application/json',body:'[]'}))
 await page.goto('/')
 await page.getByRole('button',{name:'Open navigation'}).click()
 await expect(page.locator('.sidebar.mobile-open')).toBeVisible()
 await page.locator('.sidebar.mobile-open').getByRole('link',{name:'AI Workspace'}).click()
 await expect(page.getByRole('textbox',{name:'Ask a question about your documents'})).toBeVisible()
 await page.getByRole('button',{name:'Choose knowledge sources'}).click()
 await expect(page.locator('.source-sidebar.mobile-open')).toBeVisible()
})
