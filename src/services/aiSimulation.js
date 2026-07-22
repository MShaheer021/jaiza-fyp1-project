export function analyseReview(text, settings = {}) {
  const normalized = text.toLowerCase().trim();
  let score = 8;
  const reasons = [];
  const sensitivity = settings.suspiciousKeywordSensitivity || 'medium';
  const sensitivityBoost = sensitivity === 'high' ? 10 : sensitivity === 'low' ? -8 : 0;
  if (settings.repeatedContentDetection !== false && /(best|worst|amazing|terrible).*(best|worst|amazing|terrible)/i.test(text)) {
    score += 32;
    reasons.push('Repetitive sentiment');
  }
  if ((text.match(/!/g) || []).length >= 3) {
    score += 20;
    reasons.push('Excessive punctuation');
  }
  if (text.length < 30) {
    score += 18;
    reasons.push('Very short review');
  }
  if (/(five stars|greatest|never use|absolutely terrible)/i.test(normalized)) {
    score += 24 + sensitivityBoost;
    reasons.push('High-risk phrase pattern');
  }
  score = Math.min(score, 98);
  const threshold = Number(settings.fakeReviewRiskThreshold ?? 65);
  return {
    score,
    status: score >= threshold ? 'pending' : 'approved',
    flag: score >= threshold ? reasons[0] || 'Suspicious Pattern' : 'Safe',
    reasons
  };
}
