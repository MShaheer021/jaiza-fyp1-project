export const seedReviews = [{
  id: 'r1',
  businessId: 'al-kareem',
  reviewer: 'Muhammad Bilal',
  rating: 5,
  text: 'Absolutely phenomenal food! The nihari was perfectly slow-cooked and the naan was fresh.',
  status: 'approved',
  aiFlag: 'Safe',
  duplicateScore: 8,
  helpful: 21,
  createdAt: '2026-07-07T10:24:00Z'
}, {
  id: 'r2',
  businessId: 'al-kareem',
  reviewer: 'Sara Ahmed',
  rating: 4,
  text: 'Very good food overall. The karahi has a smoky flavour and service was attentive.',
  status: 'approved',
  aiFlag: 'Safe',
  duplicateScore: 12,
  helpful: 14,
  createdAt: '2026-07-06T20:55:00Z'
}, {
  id: 'r3',
  businessId: 'style-hub',
  reviewer: 'user_xyz99',
  rating: 5,
  text: 'Best hotel ever! Amazing! Five stars! Best in all of Pakistan! Greatest!',
  status: 'pending',
  aiFlag: 'Repetition Spam',
  duplicateScore: 87,
  helpful: 0,
  createdAt: '2026-07-07T10:24:00Z'
}, {
  id: 'r4',
  businessId: 'ali-plumbing',
  reviewer: 'test_user_1',
  rating: 1,
  text: 'Worst service ever. Never use this company. Absolutely terrible. Do not hire.',
  status: 'pending',
  aiFlag: 'Sentiment Anomaly',
  duplicateScore: 79,
  helpful: 0,
  createdAt: '2026-07-07T09:18:00Z'
}];
