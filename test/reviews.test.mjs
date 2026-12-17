import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  charactersLeft,
  reviewNameError,
  reviewTextError,
  reviewStarsError,
  saveReview,
  deleteReview,
  reviewFor,
  reviewDate,
  loadReviews,
  saveReviews,
  REVIEWS_KEY,
  reviewsForProduct,
  sortReviews,
  visibleReviews,
  moreReviewsRemain,
  PAGE_SIZE,
  ownerReviews,
  setReviewHidden,
  reviewsToCsv,
  reviewProductName,
  averageRatingLine,
} from '../site/reviews.js';
import { ratingFor } from '../site/shop.js';

const longEnough = 'This mug is lovely!!';

test('the counter says how many characters are left, including 480', () => {
  assert.equal(charactersLeft('x'.repeat(20)), '480 characters left');
  assert.equal(charactersLeft(''), '500 characters left');
  assert.equal(charactersLeft('x'.repeat(499)), '1 character left');
  assert.equal(charactersLeft('x'.repeat(501)), '1 character over');
});

test('a name is required and at most 40 characters', () => {
  assert.equal(reviewNameError(''), 'Please enter your name.');
  assert.equal(reviewNameError('   '), 'Please enter your name.');
  assert.equal(reviewNameError('a'.repeat(41)), 'Your name must be 40 characters or fewer.');
  assert.equal(reviewNameError('Ada'), '');
});

test('review text is required and must be 20 to 500 characters', () => {
  assert.equal(reviewTextError(''), 'Please write your review.');
  assert.equal(reviewTextError('Too short'), 'Your review must be at least 20 characters.');
  assert.equal(reviewTextError('x'.repeat(501)), 'Your review must be 500 characters or fewer.');
  assert.equal(reviewTextError(longEnough), '');
  assert.equal(reviewTextError(`  ${longEnough}  `), '');
});

test('stars are 1 to 5 when the visitor has not rated the product yet', () => {
  assert.equal(reviewStarsError(undefined), 'Please choose a rating from 1 to 5.');
  assert.equal(reviewStarsError(0), 'Please choose a rating from 1 to 5.');
  assert.equal(reviewStarsError(6), 'Please choose a rating from 1 to 5.');
  assert.equal(reviewStarsError(4), '');
});

test('one review per product is kept, and it can be edited or deleted', () => {
  const first = saveReview([], {
    id: 'r1',
    productId: 'mug',
    name: 'Ada',
    text: longEnough,
    stars: 4,
    writtenAt: '2026-12-01T10:00:00.000Z',
  }, {});
  assert.equal(first.ok, true);
  assert.equal(first.reviews.length, 1);
  assert.equal(ratingFor(first.ratings, 'mug'), 4);
  assert.equal(reviewDate(first.reviews[0].writtenAt, new Date(2026, 11, 1)), 'Tuesday, 1 December 2026');

  const edited = saveReview(first.reviews, {
    id: 'r2',
    productId: 'mug',
    name: 'Ada Lovelace',
    text: 'This mug is still lovely today.',
    writtenAt: '2026-12-02T10:00:00.000Z',
  }, first.ratings);
  assert.equal(edited.ok, true);
  assert.equal(edited.reviews.length, 1);
  assert.equal(reviewFor(edited.reviews, 'mug').id, 'r1');
  assert.equal(reviewFor(edited.reviews, 'mug').name, 'Ada Lovelace');
  assert.equal(reviewFor(edited.reviews, 'mug').stars, 4);
  assert.equal(reviewFor(edited.reviews, 'mug').writtenAt, '2026-12-01T10:00:00.000Z');
  assert.equal(ratingFor(edited.ratings, 'mug'), 4);

  const other = saveReview(edited.reviews, {
    id: 'r3',
    productId: 'cap',
    name: 'Grace',
    text: 'The cap fits well indeed.',
    stars: 5,
    writtenAt: '2026-12-03T10:00:00.000Z',
  }, edited.ratings);
  assert.equal(other.reviews.length, 2);
  assert.equal(deleteReview(other.reviews, 'mug').length, 1);
  assert.equal(reviewFor(deleteReview(other.reviews, 'mug'), 'mug'), null);
});

test('a review is refused when the name, text or stars are not valid', () => {
  const result = saveReview([], { productId: 'mug', name: '', text: 'short', stars: 9 }, {});
  assert.equal(result.ok, false);
  assert.equal(result.reviews.length, 0);
  assert.ok(result.errors.name);
  assert.ok(result.errors.text);
  assert.ok(result.errors.stars);
});

test('reviews stay in the browser under one key', () => {
  const stored = new Map();
  const storage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
  };
  saveReviews(storage, [{ id: 'r1', productId: 'mug', name: 'Ada', text: longEnough, stars: 4, writtenAt: '2026-12-01T10:00:00.000Z' }]);
  assert.equal(stored.has(REVIEWS_KEY), true);
  assert.equal(loadReviews(storage)[0].name, 'Ada');
  storage.getItem = () => '{';
  assert.deepEqual(loadReviews(storage), []);
});

test('each product page has a Write a review form under the stars', () => {
  const page = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  const starsAt = page.indexOf('id="product-stars"');
  const formAt = page.indexOf('Write a review');
  assert.ok(starsAt > 0);
  assert.ok(formAt > starsAt);
  assert.match(page, /id="review-form"/);
  assert.match(page, /id="review-name"/);
  assert.match(page, /id="review-text"/);
  assert.match(page, /id="review-left"/);
  assert.match(page, /480 characters left|charactersLeft/);
  assert.match(page, /aria-required="true"/);
  assert.match(page, /Delete my review/);
  assert.match(page, /name="stars"/);
});

function sample(id, productId, stars, writtenAt, extra = {}) {
  return {
    id,
    productId,
    name: id,
    text: longEnough,
    stars,
    writtenAt,
    ...extra,
  };
}

test('reviews for a product are listed newest first with name, stars, date and text', () => {
  const list = [
    sample('old', 'mug', 3, '2026-01-01T00:00:00.000Z'),
    sample('new', 'mug', 5, '2026-12-01T00:00:00.000Z'),
    sample('other', 'cap', 4, '2026-12-02T00:00:00.000Z'),
  ];
  const forMug = reviewsForProduct(list, 'mug');
  assert.equal(forMug.length, 2);
  const sorted = sortReviews(forMug, 'newest');
  assert.equal(sorted[0].id, 'new');
  assert.equal(sorted[0].name, 'new');
  assert.equal(sorted[0].stars, 5);
  assert.equal(sorted[0].text, longEnough);
  assert.equal(reviewDate(sorted[0].writtenAt, new Date(2026, 11, 1)), 'Tuesday, 1 December 2026');
});

test('reviews can be sorted by highest or lowest rating, showing at most 3 until Show more', () => {
  const list = Array.from({ length: 7 }, (_, i) => sample(
    `r${i}`,
    'mug',
    (i % 5) + 1,
    `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`,
  ));
  const highest = sortReviews(reviewsForProduct(list, 'mug'), 'highest');
  assert.equal(highest[0].stars >= highest[1].stars, true);
  const lowest = sortReviews(reviewsForProduct(list, 'mug'), 'lowest');
  assert.equal(lowest[0].stars <= lowest[1].stars, true);
  assert.equal(lowest[0].stars, Math.min(...lowest.map((r) => r.stars)));
  assert.equal(PAGE_SIZE, 3);
  const first = visibleReviews(highest, PAGE_SIZE);
  assert.equal(first.length, 3);
  assert.equal(moreReviewsRemain(highest, PAGE_SIZE), true);
  const next = visibleReviews(highest, PAGE_SIZE * 2);
  assert.equal(next.length, 6);
  assert.equal(moreReviewsRemain(highest, PAGE_SIZE * 2), true);
  const last = visibleReviews(highest, PAGE_SIZE * 3);
  assert.equal(last.length, 7);
  assert.equal(moreReviewsRemain(highest, PAGE_SIZE * 3), false);
});

test('hidden reviews are not listed on the product page', () => {
  const list = [
    sample('shown', 'mug', 4, '2026-12-01T00:00:00.000Z'),
    sample('hidden', 'mug', 5, '2026-12-02T00:00:00.000Z', { hidden: true }),
  ];
  assert.deepEqual(reviewsForProduct(list, 'mug').map((r) => r.id), ['shown']);
});

test('the product page lists reviews under the form with sort and Show more', () => {
  const page = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  const formAt = page.indexOf('id="review-form"');
  const listAt = page.indexOf('id="review-list"');
  assert.ok(formAt > 0);
  assert.ok(listAt > formAt);
  assert.match(page, /id="review-sort"/);
  assert.match(page, />Newest</);
  assert.match(page, />Highest rating</);
  assert.match(page, />Lowest rating</);
  assert.match(page, /id="review-more"/);
  assert.match(page, /Show more/);
});

test('the owner table lists every review newest first and can filter by product', () => {
  const list = [
    sample('old', 'mug', 3, '2026-01-01T00:00:00.000Z'),
    sample('new', 'cap', 5, '2026-12-02T00:00:00.000Z'),
    sample('mid', 'mug', 4, '2026-06-01T00:00:00.000Z', { hidden: true }),
  ];
  const all = ownerReviews(list, '');
  assert.deepEqual(all.map((review) => review.id), ['new', 'mid', 'old']);
  assert.equal(reviewProductName('mug'), 'Mug');
  assert.equal(all[1].hidden, true);
  assert.deepEqual(ownerReviews(list, 'mug').map((review) => review.id), ['mid', 'old']);
});

test('Hide keeps the review in the owner table and off the product page until Show again', () => {
  const list = [sample('r1', 'mug', 4, '2026-12-01T00:00:00.000Z')];
  const hidden = setReviewHidden(list, 'r1', true);
  assert.equal(hidden[0].hidden, true);
  assert.equal(reviewsForProduct(hidden, 'mug').length, 0);
  assert.equal(ownerReviews(hidden, '')[0].id, 'r1');
  const shown = setReviewHidden(hidden, 'r1', false);
  assert.equal(shown[0].hidden, false);
  assert.equal(reviewsForProduct(shown, 'mug').length, 1);
  const edited = saveReview(hidden, {
    id: 'r9',
    productId: 'mug',
    name: 'Ada',
    text: longEnough,
    writtenAt: '2026-12-03T00:00:00.000Z',
  }, { mug: 4 });
  assert.equal(edited.reviews[0].hidden, true);
});

test('Download CSV uses product, name, stars, date, text and hidden', () => {
  const list = [
    sample('r1', 'mug', 4, '2026-12-01T00:00:00.000Z', { name: 'Ada, Lovelace', text: 'A lovely mug, truly.', hidden: true }),
  ];
  const csv = reviewsToCsv(list);
  const [header, row] = csv.split('\n');
  assert.equal(header, 'product,name,stars,date,text,hidden');
  assert.equal(row, 'Mug,"Ada, Lovelace",4,"Tuesday, 1 December 2026","A lovely mug, truly.",yes');
});

test('reviews.html is the owner table with a product filter, Hide and Download CSV', () => {
  const page = readFileSync(new URL('../site/reviews.html', import.meta.url), 'utf8');
  assert.match(page, /owner/);
  assert.match(page, /id="review-filter"/);
  assert.match(page, /id="owner-reviews"/);
  assert.match(page, /Hide/);
  assert.match(page, /Show again/);
  assert.match(page, /Hidden/);
  assert.match(page, /Download CSV/);
  assert.match(page, /reviewsToCsv/);
  const filterAt = page.indexOf('id="review-filter"');
  const tableAt = page.indexOf('id="owner-reviews"');
  assert.ok(filterAt > 0 && tableAt > filterAt);
  assert.match(page, /<th[^>]*>Product</);
  assert.match(page, /<th[^>]*>Name</);
  assert.match(page, /<th[^>]*>Stars</);
  assert.match(page, /<th[^>]*>Date</);
  assert.match(page, /<th[^>]*>Text</);
});

test('average rating is one decimal with the review count, or No reviews yet', () => {
  assert.equal(averageRatingLine([], 'mug'), 'No reviews yet');
  const list = [
    sample('a', 'mug', 4, '2026-12-01T00:00:00.000Z'),
    sample('b', 'mug', 5, '2026-12-02T00:00:00.000Z'),
    sample('c', 'mug', 4, '2026-12-03T00:00:00.000Z'),
    sample('d', 'tote', 1, '2026-12-04T00:00:00.000Z'),
    sample('e', 'mug', 5, '2026-12-05T00:00:00.000Z', { hidden: true }),
  ];
  assert.equal(averageRatingLine(list, 'mug'), '4.3 out of 5 (3 reviews)');
  assert.equal(averageRatingLine([sample('f', 'mug', 5, '2026-12-06T00:00:00.000Z')], 'mug'), '5.0 out of 5 (1 review)');
});

test('product page Reviews section shows name, stars, comment and the average', () => {
  const page = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  assert.match(page, /id="read-reviews"/);
  assert.match(page, /id="read-reviews-heading">Reviews</);
  assert.match(page, /id="reviews-average"/);
  assert.match(page, /id="reviews-empty"/);
  assert.match(page, /No reviews yet/);
  assert.match(page, /averageRatingLine/);
  assert.match(page, /review-name/);
  assert.match(page, /className = 'review-comment'|class="review-comment"/);
});
