import { defineConfig, devices } from '@playwright/test';
export default defineConfig({testDir:'./tests',
    fullyParallel:true,retries:process.env.CI?2:0,
    use:{baseURL:process.env.PLAYWRIGHT_BASE_URL||'http://localhost:3102',
        trace:'retain-on-failure'},webServer:process.env.PLAYWRIGHT_BASE_URL?undefined:{command:'npm run dev -- --port 3102',url:'http://localhost:3102',reuseExistingServer:false,timeout:120000},projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium'}},{name:'narrow',use:{viewport:{width:320,height:800}}}]});
