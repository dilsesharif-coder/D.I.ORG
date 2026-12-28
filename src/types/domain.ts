export type EducationCategory = 'nursery' | 'primary' | 'secondary' | 'tertiary' | 'adult';

export type UserRole = 'student' | 'teacher' | 'parent' | 'admin' | 'course_admin' | 'super_admin';

export type UserStatus = 'active' | 'pending' | 'suspended';

export type AccessType = 'free' | 'paid';

export type DeliveryMode = 'self-paced' | 'live' | 'recorded' | 'hybrid';

export type StudyGoal = 'grade_level' | 'revision' | 'remedial' | 'advanced';

export type LearnerType = 'dilse_school' | 'independent' | 'adult' | 'international';

export type LessonType = 'recorded' | 'reading' | 'live' | 'assignment' | 'quiz';

export type LibraryResourceType = 'book' | 'notes' | 'past_paper' | 'worksheet';

export type PageRoute =
  | 'home'
  | 'about'
  | 'explore'
  | 'nursery'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'adult'
  | 'uniforms'
  | 'live-classes'
  | 'recorded-lessons'
  | 'digital-library'
  | 'placement'
  | 'register'
  | 'login'
  | 'student-dashboard'
  | 'teacher-dashboard'
  | 'parent-dashboard'
  | 'admin-dashboard'
  | 'payment'
  | 'contact'
  | 'uganda-curriculum';

export interface EducationLevel {
  id: string;
  category: EducationCategory;
  name: string;
  ageRange: string;
  order: number;
  description: string;
  createdBy?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  order: number;
  type: LessonType;
  durationMinutes: number;
  summary: string;
  notesContent: string;
  published: boolean;
}

export interface Course {
  id: string;
  title: string;
  category: EducationCategory;
  className: string;
  subject: string;
  topic: string;
  accessType: AccessType;
  priceUsd: number;
  deliveryMode: DeliveryMode;
  instructorName: string;
  instructorId?: string;
  durationLabel: string;
  lessonCount: number;
  summary: string;
  published: boolean;
  hasCertificate: boolean;
  createdBy?: string;
  lessons: Lesson[];
}

export interface LiveClassItem {
  id: string;
  title: string;
  category: EducationCategory;
  className: string;
  subject: string;
  instructorName: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  accessType: AccessType;
  status: 'upcoming' | 'live' | 'completed';
  published: boolean;
  createdBy?: string;
}

export interface LibraryItem {
  id: string;
  title: string;
  author: string;
  category: EducationCategory;
  className: string;
  subject: string;
  resourceType: LibraryResourceType;
  pages: number;
  accessType: AccessType;
  summary: string;
  published: boolean;
  createdBy?: string;
}

export interface CertificateRecord {
  id: string;
  recipientUid: string;
  recipientName: string;
  courseId: string;
  courseTitle: string;
  category: EducationCategory;
  verificationCode: string;
  issuedAt: string;
}

export interface EnrollmentRecord {
  courseId: string;
  userId: string;
  courseTitle: string;
  category: EducationCategory;
  className: string;
  progressPercent: number;
  completedLessonIds: string[];
  status: 'enrolled' | 'in_progress' | 'completed';
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  highestLevel?: string;
  currentLevel?: string;
  currentClass?: string;
  studyGoal?: StudyGoal;
  subjectsOfInterest?: string;
  topicsOfInterest?: string;
  learnerType?: LearnerType;
  canVerifyPayments?: boolean;
}

export interface PlacementInput {
  highestLevel: string;
  currentLevel: EducationCategory | '';
  currentClass: string;
  studyGoal: StudyGoal;
  subjects: string[];
  topics: string;
}

export interface PlacementRecommendation {
  course: Course;
  score: number;
  matchReason: string;
}

export interface ManagedTeacher {
  id: string;
  name: string;
  email: string;
  specialty: string;
  categories: EducationCategory[];
  status: 'active' | 'pending' | 'suspended';
  coursesCount: number;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  role: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt: string;
}

export type NotificationCategory = 'academic' | 'live_class' | 'payment' | 'assignment' | 'system';

export interface NotificationRecord {
  id: string;
  recipientUid: string;
  title: string;
  body: string;
  category: NotificationCategory;
  read: boolean;
  createdBy?: string;
  createdAt: string;
}

export type ManualPaymentMethod = 'mtn_mobile_money' | 'airtel_money' | 'paypal';

export type LegacyPaymentMethod = 'pending_checkout' | 'mobile_money' | 'card' | 'scholarship';

export type PaymentMethod = ManualPaymentMethod | LegacyPaymentMethod;

export type PaymentCurrency = 'USD' | 'UGX' | 'KES' | 'TZS' | 'RWF';

export type PaymentStatus =
  | 'awaiting_payment'
  | 'submitted_for_verification'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'additional_information_required'
  | 'refunded'
  // Preserved legacy statuses for historical records
  | 'pending'
  | 'failed';

export interface PaymentRecord {
  id: string;
  paymentId?: string;
  userId: string;
  learnerName?: string;
  learnerEmail?: string;
  courseId: string;
  courseTitle: string;
  amountUsd: number;
  amount?: number;
  currency: string;
  provider: PaymentMethod;
  paymentMethod?: PaymentMethod;
  transactionReference?: string;
  paymentDate?: string;
  receiptPath?: string;
  receiptUrl?: string;
  receiptFileName?: string;
  receiptMimeType?: string;
  receiptSizeBytes?: number;
  status: PaymentStatus;
  referenceCode: string;
  createdAt: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  additionalInformationRequest?: string;
  refundReference?: string;
  refundAmount?: number;
  refundDate?: string;
  refundReason?: string;
  refundedAt?: string;
}

export interface PaymentAuditLogRecord {
  id: string;
  paymentId: string;
  action:
    | 'submitted'
    | 'resubmitted'
    | 'marked_under_review'
    | 'verified'
    | 'rejected'
    | 'additional_info_requested'
    | 'refund_recorded';
  previousStatus: PaymentStatus | 'none';
  newStatus: PaymentStatus;
  administratorUid: string;
  administratorName?: string;
  timestamp: string;
  reason?: string;
}

export interface AssignmentRecord {
  id: string;
  courseId: string;
  courseTitle: string;
  className: string;
  subject: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  type: 'assignment' | 'quiz' | 'exam';
  published: boolean;
}

export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  courseId: string;
  studentUid: string;
  studentName: string;
  content: string;
  score: number;
  feedback?: string;
  status: 'submitted' | 'graded' | 'returned';
  submittedAt: string;
}

export interface LearnerProgressRecord {
  id: string;
  studentUid: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  className: string;
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  averageQuizScore: number;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  liveClassId: string;
  liveClassTitle: string;
  studentUid: string;
  studentName: string;
  status: 'present' | 'late' | 'absent' | 'excused';
  sessionDate: string;
  recordedBy?: string;
}

export interface ParentLinkRecord {
  id: string;
  parentUid: string;
  parentName: string;
  studentUid: string;
  studentName: string;
  relationship: 'parent' | 'guardian';
  status: 'pending' | 'active' | 'revoked';
  createdAt: string;
}

export interface TeacherAssignmentRecord {
  id: string;
  teacherUid: string;
  teacherName: string;
  courseId: string;
  courseTitle: string;
  category: EducationCategory;
  className: string;
  subject: string;
  role: 'lead_instructor' | 'assistant' | 'reviewer';
  status: 'active' | 'completed';
}

export interface UserBookmarkRecord {
  itemId: string;
  itemType: 'course' | 'library' | 'lesson';
  title: string;
  createdAt: string;
}

export interface CourseModuleRecord {
  id: string;
  courseId: string;
  title: string;
  order: number;
  summary: string;
  published: boolean;
}

export interface CourseMaterialRecord {
  id: string;
  courseId: string;
  title: string;
  resourceType: 'notes' | 'worksheet' | 'slides' | 'past_paper';
  pages: number;
  summary: string;
  published: boolean;
}

export interface CourseAnnouncementRecord {
  id: string;
  courseId: string;
  title: string;
  body: string;
  authorName: string;
  published: boolean;
  createdAt: string;
}

export interface EntitlementRecord {
  id: string;
  userId: string;
  resourceType: 'course' | 'library_item';
  resourceId: string;
  paymentId: string;
  status: 'active' | 'revoked' | 'expired';
  grantedAt: string;
  grantedBy?: string;
  revokedAt?: string;
  revocationReason?: string;
}

export interface PublicCertificateRecord {
  verificationCode: string;
  recipientDisplayName: string;
  courseTitle: string;
  category: EducationCategory;
  issuedAt: string;
  status: 'valid' | 'revoked';
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorRole: UserRole;
  action: string;
  targetPath: string;
  summary: string;
  createdAt: string;
}

