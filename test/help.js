export const HELP_TOPICS = ['Orders', 'Delivery', 'Your account'];

export const HELP_ARTICLES = [
  {
    id: 'place-an-order',
    topic: 'Orders',
    title: 'How to place an order',
    paragraphs: [
      'Open the shop, add the items you want to your basket, and go to checkout when you are ready.',
      'Fill in your details, check the total, and place the order. You will get a confirmation on the next screen.',
    ],
  },
  {
    id: 'change-an-order',
    topic: 'Orders',
    title: 'Can I change an order?',
    paragraphs: [
      'If your order has not been packed yet, you can ask us to change the items or the address.',
      'Once it is packed or on its way, we cannot change it, but you can still follow it on the orders page.',
    ],
  },
  {
    id: 'cancel-an-order',
    topic: 'Orders',
    title: 'How to cancel an order',
    paragraphs: [
      'Open your orders and choose cancel if the order is still waiting to be packed.',
      'If it has already left, wait for it to arrive and then send it back using the return steps on that order.',
    ],
  },
  {
    id: 'delivery-times',
    topic: 'Delivery',
    title: 'How long does delivery take?',
    paragraphs: [
      'Most orders arrive in two to five working days, depending on your city.',
      'You will see an estimated date when you check out, and we update it if anything changes.',
    ],
  },
  {
    id: 'delivery-cost',
    topic: 'Delivery',
    title: 'What does delivery cost?',
    paragraphs: [
      'Delivery is a flat fee on small orders, and it is free once your basket reaches the free-delivery amount shown at checkout.',
      'The total always includes that fee before you pay, so there are no surprises afterwards.',
    ],
  },
  {
    id: 'track-a-parcel',
    topic: 'Delivery',
    title: 'How to track a parcel',
    paragraphs: [
      'Open the orders page and choose the order you want to follow.',
      'The status there tells you whether it is packed, on the way, or delivered.',
    ],
  },
  {
    id: 'update-your-details',
    topic: 'Your account',
    title: 'How to update your details',
    paragraphs: [
      'Use the same name and contact details at checkout each time so we can find your earlier orders.',
      'If something has changed, enter the new details on your next order. We use what you type there.',
    ],
  },
  {
    id: 'keep-your-account-safe',
    topic: 'Your account',
    title: 'Keeping your account safe',
    paragraphs: [
      'Do not share your sign-in details, and use a password only you know.',
      'If you think someone else used your account, change your password and check your recent orders.',
    ],
  },
];

export function articleById(id) {
  return HELP_ARTICLES.find((article) => article.id === id);
}

export function articlesByTopic(topic) {
  return HELP_ARTICLES.filter((article) => article.topic === topic);
}

export function articleMatches(article, query) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return true;
  const hay = `${article.title} ${article.paragraphs.join(' ')}`.toLowerCase();
  return hay.includes(needle);
}

export function filterArticles(articles, query) {
  return articles.filter((article) => articleMatches(article, query));
}

export function emptySearchMessage(query) {
  return `No articles match '${query}'`;
}


export function highlightSegments(text, query) {
  const source = String(text ?? '');
  const needle = String(query || '').trim();
  if (!needle) return [{ text: source, match: false }];
  const lower = source.toLowerCase();
  const n = needle.toLowerCase();
  const parts = [];
  let i = 0;
  while (i < source.length) {
    const found = lower.indexOf(n, i);
    if (found === -1) {
      parts.push({ text: source.slice(i), match: false });
      break;
    }
    if (found > i) parts.push({ text: source.slice(i, found), match: false });
    parts.push({ text: source.slice(found, found + needle.length), match: true });
    i = found + needle.length;
  }
  return parts;
}

export function recordVote(votes, articleId, choice) {
  const next = { ...votes };
  const current = next[articleId] ? { ...next[articleId] } : { yes: 0, no: 0 };
  if (choice === 'yes') current.yes += 1;
  if (choice === 'no') current.no += 1;
  next[articleId] = current;
  return next;
}

export function ownerRows(articles, votes) {
  return articles
    .map((article) => {
      const counts = votes[article.id] || { yes: 0, no: 0 };
      return { id: article.id, title: article.title, yes: counts.yes, no: counts.no };
    })
    .sort((a, b) => b.no - a.no || a.title.localeCompare(b.title));
}
