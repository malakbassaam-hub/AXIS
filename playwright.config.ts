import {defineConfig} from '@playwright/test';
const engine=process.env.AXIS_ENGINE==='firefox'?'firefox':'chromium';
const port=process.env.AXIS_PORT||'4617';
export default defineConfig({testDir:'./tests',timeout:30000,workers:1,fullyParallel:false,
 outputDir:process.env.AXIS_REPORT_DIR?`${process.env.AXIS_REPORT_DIR}/traces`:'test-results',
 reporter:[['list'],['json',{outputFile:process.env.AXIS_REPORT_DIR?`${process.env.AXIS_REPORT_DIR}/results.json`:'test-results/results.json'}]],
 use:{baseURL:process.env.AXIS_BASE_URL||`http://127.0.0.1:${port}`,browserName:engine,viewport:{width:1440,height:1000},trace:'retain-on-failure',
 launchOptions:{executablePath:engine==='firefox'?undefined:process.env.AXIS_BROWSER}},
 webServer:process.env.AXIS_EXTERNAL_SERVER?undefined:{command:`"${process.execPath.replaceAll('\\','/')}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${port} --strictPort`,url:`http://127.0.0.1:${port}`,reuseExistingServer:false,timeout:30000}});
