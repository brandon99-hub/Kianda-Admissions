/**
 * Automated emails sent during the admissions process.
 *
 * Each template has a built-in default below. Admins can override the subject and
 * body (and the shared footer/signature) from the admin "Email Templates" page; the
 * overrides live in the `email_templates` table. When there is no override — or it
 * can't be loaded — the default is used, so sending never depends on the database.
 *
 * Bodies use {{placeholders}}. Only the variables listed for a template are allowed.
 */

export type EmailTemplateKey =
  | 'application_received'
  | 'assessment_schedule'
  | 'assessment_pass'
  | 'rejection'
  | 'interview_invite'
  | 'admission_offer'
  | 'waitlist'
  | 'interview_rejection'
  | 'application_pdf'
  | 'footer';

export interface EmailTemplateDefinition {
  key: EmailTemplateKey;
  name: string;
  /** When the system sends this email. */
  description: string;
  variables: string[];
  defaultSubject: string;
  defaultBody: string;
}

export interface EmailTemplateOverride {
  subject: string;
  bodyHtml: string;
}

export type EmailVars = Record<string, string | number | null | undefined>;

export const VARIABLE_LABELS: Record<string, string> = {
  candidateName: "Candidate's full name",
  grade: 'Grade applied for (e.g. Grade 5)',
  gradeUpper: 'Grade in capitals (e.g. GRADE 5)',
  academicYear: 'Academic year (e.g. 2027)',
  assessmentDate: 'Assessment date',
  venue: 'Venue / location',
  interviewDate: 'Interview date',
  interviewTime: 'Interview time slot',
  deadlineDate: 'Acceptance fee payment deadline',
};

export const SAMPLE_VARS: EmailVars = {
  candidateName: 'Jane Wanjiku Doe',
  grade: 'Grade 5',
  gradeUpper: 'GRADE 5',
  academicYear: 2027,
  assessmentDate: 'Saturday, 14 November 2026',
  venue: 'School Hall',
  interviewDate: 'Tuesday, 24 November 2026',
  interviewTime: '9:00 a.m. – 9:30 a.m.',
  deadlineDate: '15 December 2026',
};

const DEFAULT_FOOTER = `<p>Yvette Odero<br><strong>Admissions Office.</strong></p><p>Kianda School<br><strong>Email:</strong> <a href="mailto:info@kiandaschool.ac.ke">info@kiandaschool.ac.ke</a><br><strong>Enquiries:</strong> 0716 875838, 0733-846959<br><a href="http://www.kiandaschool.ac.ke">www.kiandaschool.ac.ke</a></p>`;

export const EMAIL_TEMPLATE_DEFINITIONS: EmailTemplateDefinition[] = [
  {
    key: 'application_received',
    name: 'Application Received & Assessment Details',
    description: 'Sent when an application is submitted and paid (online, M-Pesa callback or manual M-Pesa code). The application PDF is attached.',
    variables: ['candidateName', 'grade', 'gradeUpper', 'academicYear', 'assessmentDate', 'venue'],
    defaultSubject: 'KIANDA ENTRANCE ASSESSMENT – {{gradeUpper}} ({{academicYear}})',
    defaultBody: `<p>Dear Parents,</p><p>Thank you for applying for a {{grade}} ({{academicYear}}) slot in Kianda School for your daughter, <strong>{{candidateName}}</strong>.</p><p>The assessment will be on <strong>{{assessmentDate}}</strong> in the <strong>{{venue}}</strong>. It will begin at 8:00 a.m. and end at 11:00 a.m. Parents will be required to leave the children and come back for them at 11:00 a.m.</p><p>You will need to register your daughter at <strong>7:45 a.m.</strong> on the day of the assessment, outside the {{venue}}, and pick her from the same place after the assessment.</p><div class="info-card"><p><strong>Your daughter should come with:</strong></p><ul><li><p>2 pencils</p></li><li><p>An eraser</p></li><li><p>Coloured pencils (pack of 12, not crayons)</p></li><li><p>A sharpener</p></li><li><p>A healthy snack</p></li></ul></div><p>Your daughter will be given a reference number on the day of the assessment.</p><p>Those who are shortlisted will be invited for an oral interview together with their parents. We will communicate to the shortlisted parents via email.</p>`,
  },
  {
    key: 'assessment_schedule',
    name: 'Assessment Schedule Notification',
    description: "Sent to every pending applicant of a grade when you set or change its assessment date or venue in Grade Management and choose to notify candidates.",
    variables: ['candidateName', 'assessmentDate', 'venue'],
    defaultSubject: 'Assessment Schedule Notification - {{candidateName}}',
    defaultBody: `<p>Dear Parents,</p><p>We are writing to inform you of the scheduled assessment details regarding <strong>{{candidateName}}</strong>'s application to Kianda School.</p><div class="info-card"><p><strong>Scheduled Assessment Date:</strong><br>{{assessmentDate}}</p><p><strong>Venue:</strong><br>{{venue}}</p></div><p>Please ensure that your daughter arrives punctually at <strong>7:45 a.m.</strong> for registration. She will need to bring the following items: 2 pencils, an eraser, coloured pencils (pack of 12, not crayons), a sharpener, and a healthy snack. Parents are required to leave the children and return to pick them up at 11:00 a.m.</p><p>We look forward to welcoming {{candidateName}} to our school.</p>`,
  },
  {
    key: 'assessment_pass',
    name: 'Assessment Stage Cleared',
    description: 'Sent from the Assessment Book when results are saved with notifications and the candidate passed.',
    variables: ['candidateName'],
    defaultSubject: 'Assessment Stage Cleared - {{candidateName}}',
    defaultBody: `<p>Dear Parents,</p><p>We are pleased to inform you that <strong>{{candidateName}}</strong> has successfully cleared the entrance assessment stage. Congratulations to her on this achievement!</p><p>Our admissions office will reach out to you shortly regarding the scheduling of the interview, which is the final stage of our admissions process.</p><p>Thank you for your continued interest in Kianda School.</p>`,
  },
  {
    key: 'rejection',
    name: 'Admission Decision – Not Successful (Assessment)',
    description: 'Sent when an application is rejected, or when assessment results are saved with notifications and the candidate did not pass.',
    variables: ['candidateName', 'academicYear'],
    defaultSubject: 'Admission Decision - {{candidateName}} ({{academicYear}})',
    defaultBody: `<p>Dear Parents,</p><p>I hope this message finds you well.</p><p>Thank you for your interest in Kianda School and for applying for a place for your daughter for the {{academicYear}} academic year. We sincerely appreciate the time and effort you invested in the application and assessment process, as well as bringing your daughter to sit the assessment.</p><p>After careful consideration, we regret to inform you that we are unable to offer your daughter a place at Kianda School at this time.</p><p>We are grateful for the interest and confidence you have shown in our school. We wish your daughter every success in her future academic journey and endeavours.</p>`,
  },
  {
    key: 'interview_invite',
    name: 'Oral Interview Invitation',
    description: 'Sent when an interview is scheduled for a candidate.',
    variables: ['candidateName', 'grade', 'academicYear', 'interviewDate', 'interviewTime', 'venue'],
    defaultSubject: 'Oral Interview Invitation - {{candidateName}}',
    defaultBody: `<p>Dear Parent,</p><p>I hope this message finds you well.</p><p>We are pleased to inform you that your daughter, <strong>{{candidateName}}</strong>, has been shortlisted for an Oral Interview for <strong>{{grade}}</strong> entry in <strong>{{academicYear}}</strong>. Kindly note that <strong>both parents are required to accompany her</strong> for the interview.</p><div class="info-card"><p><strong>Interview Details:</strong><br>Date: {{interviewDate}}<br>Time Slot: {{interviewTime}}<br>Location: {{venue}}</p></div><p>Please confirm your appointment by calling our receptionist on <strong>0716 875838</strong> or <strong>0721 547572</strong>.</p><p>We look forward to welcoming you.</p>`,
  },
  {
    key: 'admission_offer',
    name: 'Admission Offer',
    description: 'Sent when a candidate is accepted (status change or interview outcome) and the grade still has vacancies.',
    variables: ['candidateName', 'grade', 'academicYear', 'deadlineDate'],
    defaultSubject: 'Admission Offer - {{candidateName}} - {{academicYear}}',
    defaultBody: `<p>Dear Parents,</p><p>We are pleased to inform you that your daughter, <strong>{{candidateName}}</strong>, has been offered admission into <strong>{{grade}}</strong> for the year <strong>{{academicYear}}</strong>.</p><p>To secure this place, kindly pay a <strong>non-refundable acceptance fee of Kshs 25,000</strong> on or before <strong>{{deadlineDate}}</strong>. <strong>PLEASE NOTE:</strong> To finalize the registration, you must email a copy of the payment receipt or M-Pesa confirmation message to the Accounts Department at <a href="mailto:accounts@kiandaschool.ac.ke">accounts@kiandaschool.ac.ke</a>, and copy <a href="mailto:info@kiandaschool.ac.ke">info@kiandaschool.ac.ke</a>.</p><div class="info-card"><p><strong>Payment Instructions:</strong><br><strong>Paybill Number:</strong> 34104<br><strong>Account Name:</strong> {{candidateName}} – {{grade}}<br><em>(e.g., Account: Ann Susan Brown – Grade 3)</em></p></div><p>Upon receipt of your confirmation and payment, you will receive a receipt from the accounts office. The school fee structure and further admission details will then be shared with you via email.</p><p>Thank you for choosing Kianda School. We look forward to welcoming your daughter to our community.</p>`,
  },
  {
    key: 'waitlist',
    name: 'Waitlist Notification',
    description: 'Sent when a candidate is waitlisted, including when an acceptance is attempted but the grade has no vacancies left.',
    variables: ['candidateName'],
    defaultSubject: 'Waitlist Notification - {{candidateName}}',
    defaultBody: `<p>Dear Parent,</p><p>I hope this message finds you well.</p><p>Thank you for bringing your daughter for the Oral interview. We truly appreciate the time, effort, and interest you have shown in our school.</p><p>Regrettably, we are unable to offer your daughter a place at this time due to limited vacancies. However, we have placed her on our waiting list and will be happy to reconsider her application should a vacancy arise.</p><p>We remain grateful for your engagement with our school and wish your daughter every success in her future endeavours.</p>`,
  },
  {
    key: 'interview_rejection',
    name: 'Admission Decision – Not Successful (Interview)',
    description: 'Sent when the interview outcome is recorded as rejected.',
    variables: ['candidateName', 'academicYear'],
    defaultSubject: 'Admission Decision - {{candidateName}} ({{academicYear}})',
    defaultBody: `<p>Dear Parents,</p><p>Thank you for attending the oral interview with your daughter, <strong>{{candidateName}}</strong>, and for your continued interest in Kianda School.</p><p>Owing to the large number of applicants and the limited number of available places, we regret to inform you that we are unable to offer her admission at this time.</p><p>We sincerely appreciate your interest in Kianda School and wish <strong>{{candidateName}}</strong> every success in her future academic endeavours.</p>`,
  },
  {
    key: 'application_pdf',
    name: 'Application Record (PDF)',
    description: 'Sent when admins bulk-send application PDFs from the Applications page. The PDF is attached.',
    variables: ['candidateName'],
    defaultSubject: 'Kianda School Application Record - {{candidateName}}',
    defaultBody: `<p>Dear Parents,</p><p>Please find attached a copy of the official application record for <strong>{{candidateName}}</strong>.</p><p>This document is for your reference and records. If you have any questions or notice any discrepancies, please feel free to contact the admissions office.</p><p>Thank you for choosing Kianda School.</p>`,
  },
  {
    key: 'footer',
    name: 'Footer & Signature',
    description: 'The signature block shown beside the school logo at the bottom of every email.',
    variables: [],
    defaultSubject: '',
    defaultBody: DEFAULT_FOOTER,
  },
];

export const getTemplateDefinition = (key: string) =>
  EMAIL_TEMPLATE_DEFINITIONS.find(d => d.key === key);

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Placeholders used in `text` that are not allowed for the template. */
export const findUnknownPlaceholders = (text: string, allowed: string[]) => {
  const unknown = new Set<string>();
  for (const match of text.matchAll(PLACEHOLDER_RE)) {
    if (!allowed.includes(match[1])) unknown.add(match[1]);
  }
  return [...unknown];
};

const fillPlaceholders = (text: string, vars: EmailVars, escape: boolean) =>
  text.replace(PLACEHOLDER_RE, (_, name: string) => {
    const raw = vars[name];
    const value = raw === null || raw === undefined ? '' : String(raw);
    return escape ? escapeHtml(value) : value;
  });

export const getBaseLayout = (subject: string, content: string, footerHtml: string) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f7f9; }
        .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
        .header { background-color: #ffffff; padding: 20px 30px; text-align: center; border-bottom: 4px solid #ffc425; }
        .content { padding: 40px; }
        .footer { background-color: #ffffff; padding: 30px; text-align: left; font-size: 14px; color: #333; border-top: 1px solid #eee; }
        .footer p { margin: 0 0 12px 0; }
        .footer p:last-child { margin-bottom: 0; }
        .footer a { color: #0b5394; text-decoration: none; }
        .info-card { background: #f0f4f8; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc425; }
        .info-card strong { color: #18216d; }
        .info-card p { margin: 0 0 10px 0; }
        .info-card p:last-child { margin-bottom: 0; }
        .button { display: inline-block; padding: 12px 24px; background-color: #ffc425; color: #18216d; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 20px; }
        ul, ol { padding-left: 20px; }
        li { margin-bottom: 8px; }
        li p { margin: 0; }
        @media only screen and (max-width: 480px) {
            .responsive-table td {
                display: block !important;
                width: 100% !important;
                text-align: left !important;
            }
            .logo-cell {
                margin-bottom: 20px !important;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="cid:kiandalogo" alt="Kianda School" style="max-width: 120px; display: block; margin: 0 auto;" />
        </div>
        <div class="content">
            <h3 style="color: #18216d; margin-top: 0; border-bottom: 2px solid #f0f0f0; padding-bottom: 10px;">${escapeHtml(subject)}</h3>
            ${content}
        </div>
        <div class="footer">
            <div style="margin-bottom: 15px; color: #333;">--</div>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" class="responsive-table">
                <tr>
                    <td class="logo-cell" width="130" valign="top" style="padding-right: 20px;">
                        <img src="cid:kiandalogo" alt="Kianda School Logo" style="width: 100%; max-width: 130px; display: block;" />
                    </td>
                    <td class="text-cell" valign="top" style="color: #333; font-size: 14px; line-height: 1.6;">
                        ${footerHtml}
                    </td>
                </tr>
            </table>
        </div>
    </div>
</body>
</html>
`;

/**
 * Render a full email. `override` / `footerOverride` are the admin-edited versions
 * (already sanitized when saved); when absent the built-in defaults are used.
 */
export const renderEmail = (
  key: Exclude<EmailTemplateKey, 'footer'>,
  vars: EmailVars,
  override?: EmailTemplateOverride | null,
  footerOverride?: string | null,
) => {
  const def = getTemplateDefinition(key);
  if (!def) throw new Error(`Unknown email template: ${key}`);
  const subjectTemplate = override?.subject?.trim() ? override.subject : def.defaultSubject;
  const bodyTemplate = override?.bodyHtml?.trim() ? override.bodyHtml : def.defaultBody;
  const footer = footerOverride?.trim() ? footerOverride : getTemplateDefinition('footer')!.defaultBody;

  const subject = fillPlaceholders(subjectTemplate, vars, false).replace(/[\r\n]+/g, ' ').trim();
  const content = fillPlaceholders(bodyTemplate, vars, true);
  return { subject, body: getBaseLayout(subject, content, footer) };
};

/** Date formatting shared by the backend when building template variables. */
export const formatLongDate = (value?: string | Date | null, withWeekday = false) => {
  if (!value) return 'To be communicated';
  const d = new Date(value);
  if (isNaN(d.getTime())) return 'To be communicated';
  return d.toLocaleDateString('en-GB', {
    ...(withWeekday ? { weekday: 'long' as const } : {}),
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};
