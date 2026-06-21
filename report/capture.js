const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT_DIR = '/Users/aditya/.gemini/antigravity-ide/brain/5403e6a2-e133-4e5a-930d-9c92205bee99';

async function capture(mode, delay, filename) {
  console.log(`Starting capture for mode: ${mode}...`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // Navigate
  await page.goto(`http://localhost:5001/?screenshot=${mode}`, { waitUntil: 'networkidle2' });
  
  // Custom wait delay to let APIs and animations complete
  console.log(`Waiting for ${delay}ms...`);
  await new Promise(r => setTimeout(r, delay));

  // Screenshot path
  const savePath = path.join(OUT_DIR, filename);
  await page.screenshot({ path: savePath });
  console.log(`Saved screenshot to: ${savePath}`);

  await browser.close();
}

async function run() {
  try {
    await capture('home', 3000, 'home.png');
    await capture('equipment', 4000, 'equipment.png');
    await capture('safety', 6000, 'ppe.png');
    await capture('crude', 4000, 'crude.png');
    await capture('bot', 6000, 'petrobot.png');
    console.log("All screenshots captured successfully!");
  } catch (err) {
    console.error("Error capturing screenshots:", err);
  }
}

run();
