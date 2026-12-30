import { dateLine } from './greeting.js';
import { productById, ratingFor, setRating } from './shop.js';

export const NAME_LIMIT = 40;
export const REVIEW_MIN = 10;
export const REVIEW_MAX = 300;
export const REVIEWS_KEY = 'goby-shop-reviews';

export function charactersLeft(text) {
  const raw = typeof text === 'string' ? text : '';
  const left = REVIEW_MAX - raw.length;
  const count = Math.abs(left);
  const word = count === 1 ? 'character' : 'characters';
  if (left < 0) return `${count} ${word} over`;
  return `${left} ${word} left`;
}

export function reviewNameError(name) {
  const text = typeof name === 'string' ? name : '';
  if (text.length > NAME_LIMIT) return 'Your name must be 40 characters or fewer.';
  if (!text.trim()) return 'Please enter your name.';
  return '';
}

export function reviewTextError(text) {
  const raw = typeof text === 'string' ? text : '';
  if (raw.length > REVIEW_MAX) return 'Your review must be 300 characters or fewer.';
  const trimmed = raw.trim();
  if (!trimmed) return 'Please write your review.';
  if (trimmed.length < REVIEW_MIN) return 'Your review must be at least 10 characters.';
  return '';
}

export function reviewStarsError(stars) {
  const n = Number(stars);
  if (!Number.isInteger(n) || n < 1 || n > 5) return 'Please choose a rating from 1 to 5.';
  return '';
}

export function nameKey(name) {
  return String(name ?? '').trim().toLowerCase();
}

export function reviewFor(reviews, productId, name) {
  const list = Array.isArray(reviews) ? reviews : [];
  if (name !== undefined) {
    const key = nameKey(name);
    return list.find((review) => review?.productId === productId && nameKey(review.name) === key) || null;
  }
  const found = list.find((review) => review?.productId === productId);
  return found || null;
}

export function reviewDate(writtenAt, date) {
  return dateLine(date || new Date(writtenAt));
}

export function saveReview(reviews, input, ratings = {}) {
  const list = Array.isArray(reviews) ? reviews : [];
  const productId = input?.productId;
  const previous = reviewFor(list, productId, input?.name);
  const fromForm = reviewStarsError(input?.stars) ? null : Number(input.stars);
  const chosen = fromForm || ratingFor(ratings, productId);
  const errors = {
    name: reviewNameError(input?.name),
    text: reviewTextError(input?.text),
    stars: chosen ? '' : reviewStarsError(input?.stars),
  };
  if (!productId || errors.name || errors.text || errors.stars) {
    return { ok: false, reviews: list, errors, ratings };
  }
  const key = nameKey(input.name);
  const entry = {
    id: previous?.id || input.id || String(Date.now()),
    productId,
    name: input.name.trim(),
    text: input.text.trim(),
    stars: Number(chosen),
    writtenAt: input.writtenAt,
    hidden: Boolean(previous?.hidden),
  };
  const nextReviews = [entry, ...list.filter((review) => !(review.productId === productId && nameKey(review.name) === key))];
  const nextRatings = setRating(ratings, productId, chosen);
  return { ok: true, reviews: nextReviews, errors, ratings: nextRatings };
}

export function deleteReview(reviews, productId, name) {
  const list = Array.isArray(reviews) ? reviews : [];
  if (name !== undefined) {
    const key = nameKey(name);
    return list.filter((review) => !(review.productId === productId && nameKey(review.name) === key));
  }
  return list.filter((review) => review.productId !== productId);
}

export function applyRating(reviews, productId, stars) {
  if (reviewStarsError(stars)) return Array.isArray(reviews) ? reviews : [];
  return (Array.isArray(reviews) ? reviews : []).map((review) => (
    review.productId === productId ? { ...review, stars: Number(stars) } : review
  ));
}

function readableReview(review) {
  if (!review
    || typeof review.id !== 'string'
    || typeof review.productId !== 'string'
    || typeof review.name !== 'string'
    || typeof review.text !== 'string'
    || typeof review.writtenAt !== 'string'
    || reviewStarsError(review.stars)) return null;
  return {
    id: review.id,
    productId: review.productId,
    name: review.name,
    text: review.text,
    stars: Number(review.stars),
    writtenAt: review.writtenAt,
    hidden: Boolean(review.hidden),
  };
}

export function loadReviews(storage) {
  try {
    const raw = storage.getItem(REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(readableReview).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveReviews(storage, reviews) {
  storage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
}

export const PAGE_SIZE = 3;

export function reviewsForProduct(reviews, productId) {
  return (Array.isArray(reviews) ? reviews : []).filter((review) => (
    review?.productId === productId && !review.hidden
  ));
}


export function productAverage(reviews, productId) {
  const list = reviewsForProduct(reviews, productId);
  if (list.length === 0) return null;
  const sum = list.reduce((total, review) => total + Number(review.stars), 0);
  return sum / list.length;
}

export function listedReviewsLine(count) {
  const n = Number(count);
  const total = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  return total === 1 ? '1 review' : `${total} reviews`;
}

export function averageRatingLine(reviews, productId) {
  const list = reviewsForProduct(reviews, productId);
  if (list.length === 0) return 'No reviews yet';
  const average = productAverage(reviews, productId).toFixed(1);
  const word = list.length === 1 ? 'review' : 'reviews';
  return `${average} out of 5 (${list.length} ${word})`;
}

export function shopRatingLine(reviews, productId) {
  const list = reviewsForProduct(reviews, productId);
  if (list.length === 0) return 'No reviews yet';
  const average = productAverage(reviews, productId).toFixed(1);
  return `${average} (${list.length})`;
}

export function sortReviews(reviews, sort) {
  const list = Array.isArray(reviews) ? [...reviews] : [];
  if (sort === 'highest') {
    list.sort((a, b) => b.stars - a.stars || String(b.writtenAt).localeCompare(String(a.writtenAt)));
  } else if (sort === 'lowest') {
    list.sort((a, b) => a.stars - b.stars || String(b.writtenAt).localeCompare(String(a.writtenAt)));
  } else {
    list.sort((a, b) => String(b.writtenAt).localeCompare(String(a.writtenAt)));
  }
  return list;
}

export function visibleReviews(reviews, limit) {
  const list = Array.isArray(reviews) ? reviews : [];
  const cap = Number(limit);
  if (!Number.isFinite(cap) || cap < 0) return [];
  return list.slice(0, cap);
}

export function moreReviewsRemain(reviews, limit) {
  const list = Array.isArray(reviews) ? reviews : [];
  return list.length > Number(limit);
}

export function reviewProductName(productId) {
  return productById(productId)?.name || String(productId || '');
}

export function ownerReviews(reviews, productId = '') {
  const list = (Array.isArray(reviews) ? reviews : []).filter(Boolean);
  const wanted = typeof productId === 'string' ? productId : '';
  const filtered = wanted ? list.filter((review) => review.productId === wanted) : list;
  return sortReviews(filtered, 'newest');
}

export function setReviewHidden(reviews, id, hidden) {
  return (Array.isArray(reviews) ? reviews : []).map((review) => (
    review?.id === id ? { ...review, hidden: Boolean(hidden) } : review
  ));
}

function csvCell(value) {
  const raw = String(value ?? '');
  if (/[",\n]/.test(raw)) return `"${raw.replaceAll('"', '""')}"`;
  return raw;
}

export function reviewsToCsv(reviews) {
  const rows = ['product,name,stars,date,text,hidden'];
  for (const review of ownerReviews(reviews)) {
    rows.push([
      reviewProductName(review.productId),
      review.name,
      review.stars,
      reviewDate(review.writtenAt),
      review.text,
      review.hidden ? 'yes' : 'no',
    ].map(csvCell).join(','));
  }
  return rows.join('\n');
}
