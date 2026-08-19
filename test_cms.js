const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Navigate to CMS
  await page.goto('http://localhost:3000');
  
  // Wait for login or redirect
  await page.waitForTimeout(1000);
  
  // If login page, fill it
  if (page.url().includes('login') || (await page.$('input[type="email"]'))) {
    await page.fill('input[type="email"]', 'admin@peblotv.com');
    await page.fill('input[type="password"]', 'admin');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1000);
  }
  
  // Go to Shows
  await page.goto('http://localhost:3000/shows');
  await page.waitForTimeout(1000);
  
  // Click the first show
  const firstShow = await page.$('tbody tr');
  if (firstShow) {
    await firstShow.click();
    await page.waitForTimeout(1000);
    
    // Go to Artwork tab
    await page.click('button:has-text("Artwork")');
    await page.waitForTimeout(1000);
    
    // Find the first ArtworkUploadCard div that is clickable
    const uploadDiv = await page.$('.border-dashed.cursor-pointer');
    if (uploadDiv) {
      console.log('Found upload div, clicking it...');
      
      // We expect a file chooser to open
      const [fileChooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        uploadDiv.click()
      ]);
      
      console.log('File chooser opened successfully!');
    } else {
      console.log('Could not find upload div');
    }
  } else {
    console.log('No shows found');
  }
  
  await browser.close();
})();
