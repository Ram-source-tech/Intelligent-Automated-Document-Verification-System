import { test,expect } from '@playwright/test'
test('workspace loads',async({page})=>{await page.goto('/');await expect(page.getByRole('heading',{name:'AI Analysis Overview'})).toBeVisible();await expect(page.getByText('documind')).toBeVisible()})
