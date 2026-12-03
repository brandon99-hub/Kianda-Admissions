export type Step = 'candidate' | 'parent' | 'additional' | 'documents' | 'payment' | 'payment_polling';

export interface SchoolHistory {
  type?: string;
  name: string;
  years: string;
  category?: 'Kianda School' | 'Other' | '';
}

export interface CandidateInfo {
  grade: string;
  fullName: string;
  dob: string;
  religion: string;
  denomination: string;
  birthOrder: string;
  medicalInfo: string;
  assessmentNo?: string;
  passportPhoto?: string;
  passportPhotoPreview?: string;
  isCurrentKiandaStudent?: boolean;
  currentSchoolType?: 'Kianda School' | 'Other' | '';
  schools: SchoolHistory[];
}

export interface ParentDetails {
  fatherName: string;
  fatherPhone: string;
  fatherEmail: string;
  fatherProfession: string;
  fatherWork: string;
  fatherAltContactName: string;
  fatherAltContactPhone: string;
  fatherAltContactRelation: string;
  
  motherName: string;
  motherPhone: string;
  motherEmail: string;
  motherProfession: string;
  motherWork: string;
  motherAltContactName: string;
  motherAltContactPhone: string;
  motherAltContactRelation: string;
  
  residency: string;
  fatherResidency?: string;
  motherResidency?: string;
}

export interface Sibling {
  name: string;
  dob?: string; // YYYY-MM-DD

  grade: string;
  relationship: string;
  schoolType?: string; // 'Kianda School', 'Other', or ''
  schoolName?: string;
  kiandaOrder?: string;
}

export interface AdditionalInfo {
  siblings: Sibling[];
  /** UI-only answer to "does the applicant have siblings?"; null/undefined = not answered yet. Never stored. */
  hasSiblings?: boolean | null;
  motivation: string;
  source: string;
  sourceOther?: string;
  hasAppliedBefore: boolean;
  previousApplicationYears: string[];
}

export interface PaymentDetails {
  mpesaCode: string;
  phoneNumber?: string;
  paymentMethod?: 'stk' | 'manual';
  checkoutRequestId?: string;
  applicationId?: number;
}

export interface ApplicationState {
  currentStep: Step;
  candidate: CandidateInfo;
  parent: ParentDetails;
  additional: AdditionalInfo;
  payment: PaymentDetails;
  documents: Record<string, string>;
  consentGiven: boolean;
  highestStepIdx?: number;
  lastUpdated: string; // ISO string for expiry logic
}
