import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greeting, todayLine, yearEndLine, lastUpdatedLine, copyButtonLabel, COPY_RESET_MS } from '../site/greeting.js';

test('greets a name', () => assert.equal(greeting('Ann'), 'Welcome, Ann!'));
test('greets someone without a name', () => assert.equal(greeting(''), 'Welcome!'));

test('shows today under the greeting in English', () => {
  const date = new Date(2026, 11, 15);
  assert.equal(todayLine(date), 'Today is Tuesday, 15 December 2026');
});

test('shows how many days are left in this year under the date', () => {
  const date = new Date(2026, 11, 16);
  assert.equal(yearEndLine(date), '16 days left in 2026');
});

test('says day, not days, when one day is left', () => {
  const date = new Date(2026, 11, 31);
  assert.equal(yearEndLine(date), '1 day left in 2026');
});

test('page shows the year-end line directly under the date', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const today = html.indexOf('id="today"');
  const yearEnd = html.indexOf('id="year-end"');
  assert.ok(today !== -1 && yearEnd > today, 'year-end line should sit under the date');
  assert.match(html, /yearEndLine/);
});

test('shortens a name longer than 20 characters', () => {
  assert.equal(greeting('Bartholomew Montgomery-Smythe'), 'Welcome, Bartholomew Montgome…!');
});

test('keeps a name of exactly 20 characters', () => {
  assert.equal(greeting('Bartholomew Montgome'), 'Welcome, Bartholomew Montgome!');
});

test('copy button starts as Copy greeting', () => {
  assert.equal(copyButtonLabel(false), 'Copy greeting');
});

test('copy button says Copied! after a copy', () => {
  assert.equal(copyButtonLabel(true), 'Copied!');
});

test('copied label lasts two seconds', () => {
  assert.equal(COPY_RESET_MS, 2000);
});

function channel(hex, start) {
  return parseInt(hex.slice(start, start + 2), 16) / 255;
}

function luminance(hex) {
  const r = channel(hex, 1);
  const g = channel(hex, 3);
  const b = channel(hex, 5);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('page uses a dark background, soft grey words and a soft green greeting', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const body = style.match(/body\s*\{([^}]*)\}/)[1];
  const background = body.match(/background:\s*(#[0-9a-fA-F]{6})/)[1];
  const color = body.match(/color:\s*(#[0-9a-fA-F]{6})/)[1];
  const headingRule = style.match(/h1\s*\{([^}]*)\}/);
  assert.ok(headingRule, 'greeting heading should have its own colour');
  const heading = headingRule[1].match(/color:\s*(#[0-9a-fA-F]{6})/)[1];
  assert.ok(luminance(background) < 0.15, `background ${background} should be dark`);
  assert.ok(luminance(color) > 0.55 && luminance(color) < 0.85, `text ${color} should be soft light grey`);
  const red = parseInt(heading.slice(1, 3), 16);
  const green = parseInt(heading.slice(3, 5), 16);
  const blue = parseInt(heading.slice(5, 7), 16);
  assert.ok(green > red + 20 && green > blue + 10, `heading ${heading} should be green`);
  assert.ok(green < 210 && red > 80, `heading ${heading} should be a soft green, not neon`);
});

test('page has a small footer that says Built with Goby · 2026 and opens goby.chat in a new tab', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const footer = html.match(/<footer[\s\S]*?<\/footer>/);
  assert.ok(footer, 'page should have a footer at the bottom');
  assert.match(footer[0], /Built with Goby · 2026/);
  assert.doesNotMatch(footer[0], /Made with Goby/);
  assert.match(footer[0], /href="https:\/\/goby\.chat"/);
  assert.match(footer[0], /target="_blank"/);
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.match(style, /footer\s*\{[^}]*font-size:\s*0\.85rem/);
  const body = style.match(/body\s*\{([^}]*)\}/)[1];
  assert.match(body, /min-height:\s*100vh/, 'page should fill the screen so the footer can sit at the bottom');
  assert.match(body, /display:\s*flex/, 'page should stack its parts so the footer can drop to the bottom');
  assert.match(body, /flex-direction:\s*column/);
  assert.match(style, /footer\s*\{[^}]*margin-top:\s*auto/, 'footer should be pushed to the bottom of the page');
});

test('browser tab says Goby factory test', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  assert.match(html, /<title>Goby factory test<\/title>/);
});

test('copy greeting button is a little bigger so a finger can tap it on a phone', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const button = style.match(/button\s*\{([^}]*)\}/);
  assert.ok(button, 'copy button should have its own size');
  const rule = button[1];
  const minHeight = rule.match(/min-height:\s*([\d.]+)px/);
  assert.ok(minHeight, 'button should set a minimum height in pixels');
  assert.ok(Number(minHeight[1]) >= 44, 'button should be at least 44px tall so a finger can tap it');
  assert.match(rule, /font-size:\s*1\.125rem/, 'button words should be a little larger');
  assert.match(rule, /padding:\s*0\.75rem 1\.25rem/, 'button should have a little more room around the words');
});

test('a light grey line sits between the greeting area and the footer', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const footer = style.match(/footer\s*\{([^}]*)\}/)[1];
  const line = footer.match(/border-top:\s*1px solid (#[0-9a-fA-F]{6})/);
  assert.ok(line, 'footer should have a thin top line separating it from the greeting area');
  assert.ok(luminance(line[1]) > 0.55 && luminance(line[1]) < 0.85, `line ${line[1]} should be light grey`);
});

test('a small Last updated note sits under the copy button and uses the date line format', () => {
  const date = new Date(2026, 11, 16);
  assert.equal(lastUpdatedLine(date), 'Last updated Wednesday, 16 December 2026');
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const button = html.indexOf('id="copy-greeting"');
  const note = html.indexOf('id="last-updated"');
  const today = html.indexOf('id="today"');
  assert.ok(button !== -1 && note > button, 'Last updated note should sit under the copy button');
  assert.ok(today === -1 || note < today, 'Last updated note should sit directly under the copy button');
  assert.match(html, /lastUpdatedLine/);
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const rule = style.match(/#last-updated\s*\{([^}]*)\}/);
  assert.ok(rule, 'Last updated note should have its own style');
  assert.match(rule[1], /font-size:\s*0\.75rem/, 'note should be smaller than the button');
  assert.match(rule[1], /font-style:\s*italic/, 'note should be italic');
  assert.match(rule[1], /color:\s*#9aa1ab/, 'note should be grey so it looks secondary');
});

test('a Version 1.8 line sits under the Last updated note in the same small grey italic style', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const last = html.indexOf('id="last-updated"');
  const version = html.indexOf('id="site-version"');
  const today = html.indexOf('id="today"');
  assert.ok(last !== -1 && version > last, 'Version line should sit under the Last updated note');
  assert.ok(today === -1 || version < today, 'Version line should sit directly under the Last updated note');
  assert.match(html, />Version 1\.8</);
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const rule = style.match(/#site-version\s*\{([^}]*)\}/) || style.match(/#last-updated\s*,\s*#site-version\s*\{([^}]*)\}/) || style.match(/#site-version\s*,\s*#last-updated\s*\{([^}]*)\}/);
  assert.ok(rule, 'Version line should use the same small grey italic style as Last updated');
  assert.match(rule[1], /font-size:\s*0\.75rem/, 'version should be small');
  assert.match(rule[1], /font-style:\s*italic/, 'version should be italic');
  assert.match(rule[1], /color:\s*#9aa1ab/, 'version should be grey');
});
