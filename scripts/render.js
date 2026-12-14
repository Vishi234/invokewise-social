#!/usr/bin/env node
// Renders one day's post spec into media/<date>/.
// Usage: node scripts/render.js calendar/2026-12-15.json
//   carousel -> s1.jpg … sN.jpg (1080x1350)   reel -> reel.mp4 (1080x1920, 30 fps, AAC) + cover.jpg
//   both     -> story.jpg (1080x1920)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const specPath = path.resolve(process.argv[2] || '');
if (!fs.existsSync(specPath)) { console.error('spec not found: ' + specPath); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const outDir = path.join(ROOT, 'media', spec.date);
fs.mkdirSync(outDir, { recursive: true });
const tpl = (f) => 'file://' + path.join(ROOT, 'templates', f);

(async () => {
  const browser = await chromium.launch();
  try {
    if (spec.format === 'carousel') {
      const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
      await page.goto(tpl('slide.html'));
      await page.evaluate(() => document.fonts.ready);
      for (let i = 0; i < spec.slides.length; i++) {
        await page.evaluate(([s, i, n]) => window.renderSlide(s, i, n), [spec.slides[i], i, spec.slides.length]);
        await page.screenshot({ path: path.join(outDir, `s${i + 1}.jpg`), type: 'jpeg', quality: 92 });
      }
      await page.close();
    } else if (spec.format === 'reel') {
      const fps = 30;
      const frames = path.join('/tmp', `frames-${spec.date}`);
      fs.rmSync(frames, { recursive: true, force: true });
      fs.mkdirSync(frames, { recursive: true });
      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await page.goto(tpl('reel.html'));
      await page.evaluate(() => document.fonts.ready);
      const { duration, events } = await page.evaluate((s) => window.setup(s), spec);
      const n = Math.ceil(duration * fps);
      for (let f = 0; f < n; f++) {
        await page.evaluate((t) => window.renderAt(t), f / fps);
        await page.screenshot({ path: path.join(frames, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
      }
      // cover = last frame (end card)
      fs.copyFileSync(path.join(frames, `f${String(n - 1).padStart(5, '0')}.jpg`), path.join(outDir, 'cover.jpg'));
      await page.close();
      // audio: soft "pop" on every bubble and on the end card, over silence
      const inputs = ['-f', 'lavfi', '-t', String(duration), '-i', 'anullsrc=r=44100:cl=stereo'];
      const parts = [];
      events.forEach((ev, k) => {
        const freq = k === events.length - 1 ? 520 : (k % 2 ? 880 : 660);
        inputs.push('-f', 'lavfi', '-t', '0.12', '-i', `sine=frequency=${freq}:sample_rate=44100`);
        const ms = Math.round(ev * 1000);
        parts.push(`[${k + 1}:a]volume=0.35,afade=t=in:d=0.01,afade=t=out:st=0.03:d=0.09,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[p${k}]`);
      });
      const mix = `[0:a]${events.map((_, k) => `[p${k}]`).join('')}amix=inputs=${events.length + 1}:normalize=0[a]`;
      const audio = path.join(frames, 'audio.m4a');
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', parts.concat(mix).join(';'), '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', audio]);
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.jpg'), '-i', audio,
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-crf', '20', '-movflags', '+faststart',
        '-c:a', 'copy', '-shortest', path.join(outDir, 'reel.mp4')]);
      fs.rmSync(frames, { recursive: true, force: true });
    } else {
      throw new Error('unknown format ' + spec.format);
    }
    if (spec.story) {
      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await page.goto(tpl('slide.html'));
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate((s) => window.renderStory(s), spec.story);
      await page.screenshot({ path: path.join(outDir, 'story.jpg'), type: 'jpeg', quality: 92 });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log('rendered ' + outDir + ': ' + fs.readdirSync(outDir).join(', '));
})().catch((e) => { console.error(e); process.exit(1); });
