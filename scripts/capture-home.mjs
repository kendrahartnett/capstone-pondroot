import {chromium} from '@playwright/test';

const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 await page.goto(process.env.PONDROOT_SCREENSHOT_URL||'http://localhost:3102/',{waitUntil:'networkidle'});
 await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
 await page.screenshot({path:'docs/images/home.png',fullPage:true});
}finally{await browser.close();}
