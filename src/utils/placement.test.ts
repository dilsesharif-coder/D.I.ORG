import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProgressPercent,
  filterCoursesByCriteria,
  formatAccessLabel,
  getAvailableSubjects,
  getMaxCatalogPrice,
  recommendCoursesForPlacement,
  slugifyId,
} from './placement';
import { validateContactForm, validateEmail, isSafeHttpUrl } from './validation';
import type { Course } from '../types/domain';

const sampleCourses: Course[] = [
  {
    id: 'n1',
    title: 'Early Phonics and Sound Play',
    category: 'nursery',
    className: 'Baby Class',
    subject: 'Literacy',
    topic: 'Phonics',
    accessType: 'free',
    priceUsd: 0,
    deliveryMode: 'recorded',
    instructorName: 'Grace Namuli',
    durationLabel: '4 weeks',
    lessonCount: 4,
    summary: 'Foundational letter sounds and songs for young learners.',
    published: true,
    hasCertificate: true,
    lessons: [],
  },
  {
    id: 'p4',
    title: 'Primary 4 Fractions and Decimals',
    category: 'primary',
    className: 'Primary 4',
    subject: 'Mathematics',
    topic: 'Fractions',
    accessType: 'free',
    priceUsd: 0,
    deliveryMode: 'hybrid',
    instructorName: 'Samuel Okello',
    durationLabel: '6 weeks',
    lessonCount: 6,
    summary: 'Clear visual fraction models and practice exercises.',
    published: true,
    hasCertificate: true,
    lessons: [],
  },
  {
    id: 's1',
    title: 'Senior 1 Algebra Foundations',
    category: 'secondary',
    className: 'Senior 1',
    subject: 'Mathematics',
    topic: 'Algebra',
    accessType: 'paid',
    priceUsd: 25,
    deliveryMode: 'live',
    instructorName: 'Dr. Miriam Atieno',
    durationLabel: '8 weeks',
    lessonCount: 8,
    summary: 'Bridge from primary arithmetic to secondary algebraic expressions.',
    published: true,
    hasCertificate: true,
    lessons: [],
  },
  {
    id: 'draft-1',
    title: 'Hidden Draft Course',
    category: 'adult',
    className: 'ICT Skills',
    subject: 'ICT',
    topic: 'Draft',
    accessType: 'free',
    priceUsd: 0,
    deliveryMode: 'self-paced',
    instructorName: 'Admin',
    durationLabel: '2 weeks',
    lessonCount: 2,
    summary: 'Unpublished draft excluded from recommendations.',
    published: false,
    hasCertificate: false,
    lessons: [],
  },
];

test('recommendCoursesForPlacement boosts exact class and subject matches', () => {
  const recs = recommendCoursesForPlacement(sampleCourses, {
    highestLevel: 'Primary',
    currentLevel: 'primary',
    currentClass: 'Primary 4',
    studyGoal: 'grade_level',
    subjects: ['Mathematics'],
    topics: 'fractions',
  });
  assert.equal(recs.length, 3); // Draft excluded
  assert.equal(recs[0].course.id, 'p4');
  assert.ok(recs[0].score > recs[1].score);
});

test('recommendCoursesForPlacement prioritizes next tier for advanced learners', () => {
  const recs = recommendCoursesForPlacement(sampleCourses, {
    highestLevel: 'Primary',
    currentLevel: 'primary',
    currentClass: 'Primary 7',
    studyGoal: 'advanced',
    subjects: ['Mathematics'],
    topics: 'algebra',
  });
  assert.equal(recs[0].course.id, 's1');
});

test('calculateProgressPercent clamps cleanly between 0 and 100', () => {
  assert.equal(calculateProgressPercent(0, 5), 0);
  assert.equal(calculateProgressPercent(3, 6), 50);
  assert.equal(calculateProgressPercent(10, 4), 100);
  assert.equal(calculateProgressPercent(2, 0), 0);
});

test('filterCoursesByCriteria filters by access type, category, and search', () => {
  const filtered = filterCoursesByCriteria(sampleCourses, {
    category: 'secondary',
    accessType: 'paid',
    search: 'algebra',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 's1');
});

test('filterCoursesByCriteria combines subject, level, price range, max price, and tokenized search simultaneously', () => {
  const extended: Course[] = [
    ...sampleCourses,
    {
      id: 's2-bio',
      title: 'Senior 2 Cell Biology Intensive',
      category: 'secondary',
      className: 'Senior 2',
      subject: 'Biology',
      topic: 'Cells',
      accessType: 'paid',
      priceUsd: 60,
      deliveryMode: 'recorded',
      instructorName: 'Grace Namuli',
      durationLabel: '6 weeks',
      lessonCount: 6,
      summary: 'Deep dive into cellular structure and division.',
      published: true,
      hasCertificate: true,
      lessons: [],
    },
  ];

  // Simultaneous level + subject + price range + max price ceiling
  const mathPaid = filterCoursesByCriteria(extended, {
    category: 'secondary',
    subject: 'Mathematics',
    priceRange: '25_to_50',
    maxPriceUsd: 30,
  });
  assert.deepEqual(mathPaid.map((c) => c.id), ['s1']);

  // Multi-subject + price over $50
  const bioHigh = filterCoursesByCriteria(extended, {
    subjects: ['Biology', 'Mathematics'],
    priceRange: 'over_50',
  });
  assert.deepEqual(bioHigh.map((c) => c.id), ['s2-bio']);

  // Tokenized AND search matches across className + subject
  const tokenMatch = filterCoursesByCriteria(extended, {
    search: 'primary fractions',
  });
  assert.deepEqual(tokenMatch.map((c) => c.id), ['p4']);

  // Free only + sort title ascending
  const freeSorted = filterCoursesByCriteria(extended, {
    priceRange: 'free',
    sortBy: 'title_asc',
  });
  assert.equal(freeSorted[0].id, 'n1');

  // Price descending puts $60 course first
  const priceDesc = filterCoursesByCriteria(extended, { sortBy: 'price_desc' });
  assert.equal(priceDesc[0].id, 's2-bio');

  // Helpers reflect dynamic catalog values
  assert.ok(getAvailableSubjects(extended).includes('Biology'));
  assert.equal(getMaxCatalogPrice(extended), 75);
});

test('slugifyId and formatAccessLabel return safe deterministic values', () => {
  assert.equal(slugifyId('Senior 3 Physics: Waves & Light!'), 'senior-3-physics-waves-light');
  assert.equal(formatAccessLabel('free', 0), 'Free access');
  assert.equal(formatAccessLabel('paid', 30), '$30 USD');
});

test('validation helpers reject bad emails, unsafe URLs, and short messages', () => {
  assert.ok(validateEmail('not-an-email') !== null);
  assert.equal(validateEmail('learner@dilse.edu'), null);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('https://dilse-international-schools-smis.ai.studio/'), true);

  const badContact = validateContactForm({ name: 'A', email: 'bad', subject: 'Hi', message: 'Short' });
  assert.equal(badContact.valid, false);
  assert.ok(badContact.errors.name && badContact.errors.email && badContact.errors.subject && badContact.errors.message);

  const goodContact = validateContactForm({
    name: 'Amina Hassan',
    email: 'amina@example.org',
    subject: 'Course Placement Question',
    message: 'I would like guidance enrolling my child in Primary 5 mathematics.',
  });
  assert.equal(goodContact.valid, true);
});
