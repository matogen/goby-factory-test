import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HELP_ARTICLES,
  HELP_TOPICS,
  articleById,
  articlesByTopic,
  filterArticles,
  emptySearchMessage,
  highlightSegments,
  recordVote,
  ownerRows,
} from '../site/help.js';

test('eight short articles in Orders, Delivery and Your account, each with a title and two paragraphs', () => {
  assert.equal(HELP_ARTICLES.length, 8);
  assert.deepEqual(HELP_TOPICS, ['Orders', 'Delivery', 'Your account']);
  const ids = new Set();
  for (const article of HELP_ARTICLES) {
    assert.ok(HELP_TOPICS.includes(article.topic), article.topic);
    assert.ok(article.id);
    assert.ok(article.title.length > 0);
    assert.equal(article.paragraphs.length, 2);
    assert.ok(article.paragraphs[0].length > 0);
    assert.ok(article.paragraphs[1].length > 0);
    ids.add(article.id);
  }
  assert.equal(ids.size, 8);
  for (const topic of HELP_TOPICS) {
    assert.ok(articlesByTopic(topic).length > 0, topic);
  }
});

test('article lookup by id', () => {
  const first = HELP_ARTICLES[0];
  assert.equal(articleById(first.id)?.title, first.title);
  assert.equal(articleById('missing'), undefined);
});

test('search matching ignores capital letters and looks in the title and the text', () => {
  const titled = HELP_ARTICLES.find((article) => /order/i.test(article.title));
  assert.ok(titled);
  const byTitle = filterArticles(HELP_ARTICLES, titled.title.toUpperCase());
  assert.ok(byTitle.some((article) => article.id === titled.id));

  const word = HELP_ARTICLES[0].paragraphs[0].split(/\s+/).find((part) => part.length > 4);
  assert.ok(word);
  const byBody = filterArticles(HELP_ARTICLES, word.toLowerCase());
  assert.ok(byBody.length > 0);
  assert.ok(byBody.every((article) => `${article.title} ${article.paragraphs.join(' ')}`.toLowerCase().includes(word.toLowerCase())));

  assert.equal(filterArticles(HELP_ARTICLES, '').length, HELP_ARTICLES.length);
});

test('no match message uses the word they typed', () => {
  assert.equal(emptySearchMessage('xyz'), "No articles match 'xyz'");
  assert.equal(filterArticles(HELP_ARTICLES, 'zzzz-not-a-real-article').length, 0);
});


test('matching words are highlighted in the title and the text', () => {
  const parts = highlightSegments('How to place an order', 'ORDER');
  assert.ok(parts.some((part) => part.match && part.text.toLowerCase() === 'order'));
  assert.equal(parts.filter((part) => part.match).map((part) => part.text).join('').toLowerCase(), 'order');
  const none = highlightSegments('Hello', '');
  assert.deepEqual(none, [{ text: 'Hello', match: false }]);
});

test('help page has a search box and a no-match message', () => {
  const helpPage = readFileSync(new URL('../site/help.html', import.meta.url), 'utf8');
  assert.match(helpPage, /<input[^>]*id="help-search"/);
  assert.match(helpPage, /type="search"/);
  assert.match(helpPage, /emptySearchMessage/);
  assert.match(helpPage, /highlightSegments/);
  assert.match(helpPage, /filterArticles/);
});
test('yes and no counts sort by most No first', () => {
  let votes = {};
  votes = recordVote(votes, 'a', 'yes');
  votes = recordVote(votes, 'a', 'no');
  votes = recordVote(votes, 'b', 'no');
  votes = recordVote(votes, 'b', 'no');
  votes = recordVote(votes, 'c', 'yes');
  const articles = [
    { id: 'a', title: 'A' },
    { id: 'b', title: 'B' },
    { id: 'c', title: 'C' },
  ];
  const rows = ownerRows(articles, votes);
  assert.deepEqual(rows.map((row) => row.id), ['b', 'a', 'c']);
  assert.equal(rows[0].no, 2);
  assert.equal(rows[0].yes, 0);
  assert.equal(rows[1].no, 1);
  assert.equal(rows[1].yes, 1);
  assert.equal(rows[2].yes, 1);
  assert.equal(rows[2].no, 0);
});

test('help pages list topics and open an article by id with a back to help link', () => {
  const helpPage = readFileSync(new URL('../site/help.html', import.meta.url), 'utf8');
  const articlePage = readFileSync(new URL('../site/help-article.html', import.meta.url), 'utf8');
  assert.match(helpPage, /help-article\.html\?id=/);
  assert.match(articlePage, /Back to help/);
  assert.match(articlePage, /help\.html/);
});

test('every page of the site has a Help link in the header', () => {
  const pages = [
    'index.html',
    'book.html',
    'shop.html',
    'product.html',
    'cart.html',
    'checkout.html',
    'orders.html',
    'events.html',
    'event.html',
    'staff.html',
    'help.html',
    'help-article.html',
  ];
  for (const page of pages) {
    const html = readFileSync(new URL(`../site/${page}`, import.meta.url), 'utf8');
    assert.match(html, /href="help\.html">Help<\/a>/, page);
  }
});

test('article page asks was this helpful with Yes and No and thanks', () => {
  const articlePage = readFileSync(new URL('../site/help-article.html', import.meta.url), 'utf8');
  assert.match(articlePage, /Was this helpful\?/);
  assert.match(articlePage, />Yes</);
  assert.match(articlePage, />No</);
  assert.match(articlePage, /Thanks for telling us/);
});

test('owner view is at help.html?owner=1 and lists yes and no counts', () => {
  const helpPage = readFileSync(new URL('../site/help.html', import.meta.url), 'utf8');
  assert.match(helpPage, /owner=1|owner === ['"]1['"]|get\(['"]owner['"]\)/);
  assert.match(helpPage, /ownerRows/);
});

test('the help page heading is "Help centre"', () => {
  const helpPage = readFileSync(new URL('../site/help.html', import.meta.url), 'utf8');
  assert.match(helpPage, /<h1>Help centre<\/h1>/);
});

test('help page shows contact line under the heading', () => {
  const helpPage = readFileSync(new URL('../site/help.html', import.meta.url), 'utf8');
  assert.match(helpPage, /Can't find it\? Email us at help@example\.com/);
});

test('help page says we answer within one working day under the heading', () => {
  const helpPage = readFileSync(new URL('../site/help.html', import.meta.url), 'utf8');
  assert.match(helpPage, /We usually answer within one working day/);
});
