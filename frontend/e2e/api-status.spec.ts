import { expect,test } from '@playwright/test'

test('dashboard explains API outages and can retry when the API returns',async({page})=>{
 let apiAvailable=false
 await page.route('**/api/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/health')){
   return route.fulfill(apiAvailable
    ?{status:200,contentType:'application/json',body:JSON.stringify({status:'ok',service:'DocuMind API'})}
    :{status:503,contentType:'application/json',body:JSON.stringify({detail:'API unavailable'})})
  }
  const data=path.endsWith('/stats')?{documents:0,conversations:0,chunks:0,storage_bytes:0}:[]
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)})
 })
 await page.goto('/')
 await expect(page.getByRole('alert')).toContainText("Can't reach the DocuMind API")
 apiAvailable=true
 await page.getByRole('button',{name:'Retry connection'}).click()
 await expect(page.getByRole('alert')).toHaveCount(0)
})
