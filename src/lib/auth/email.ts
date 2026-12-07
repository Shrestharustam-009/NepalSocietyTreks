import "server-only";
import nodemailer from "nodemailer";

function getSiteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return null;

  const port = Number.parseInt(process.env.SMTP_PORT || "465", 10);
  const secure = process.env.SMTP_SECURE !== "false";
  const from =
    process.env.EMAIL_FROM?.trim() ||
    `Nepal Society Treks <${user}>`;

  return { host, port, secure, user, pass, from };
}

async function sendEmailMessage(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  previewUrl?: string;
  replyTo?: string;
}): Promise<void> {
  const smtp = getSmtpConfig();

  if (!smtp) {
    console.info("\n┌─────────────────────────────────────────────────────────────────────────");
    console.info("│ [EMAIL PREVIEW — SMTP not configured]");
    console.info(`│ To:      ${params.to}`);
    if (params.replyTo) {
      console.info(`│ ReplyTo: ${params.replyTo}`);
    }
    console.info(`│ Subject: ${params.subject}`);
    if (params.previewUrl) {
      console.info(`│ Action:  ${params.previewUrl}`);
    } else {
      console.info(`│ Body:    ${params.text}`);
    }
    console.info("└─────────────────────────────────────────────────────────────────────────\n");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  await transporter.sendMail({
    from: smtp.from,
    to: params.to,
    ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    subject: params.subject,
    html: params.html,
    text: params.text,
  });
}

function wrapEmailHtml(title: string, bodyHtml: string): string {
  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#071317; color:#f4f7f8; padding:32px 16px;">
    <div style="max-width:560px; margin:0 auto; background:#0c1e24; border:1px solid #c59a4a66; border-radius:12px; padding:32px;">
      <p style="margin:0 0 8px; font-size:11px; letter-spacing:3px; text-transform:uppercase; color:#e8b765;">Nepal Society Treks</p>
      <h1 style="margin:0 0 18px; font-size:22px; color:#ffffff; font-weight:600;">${title}</h1>
      <div style="font-size:14px; line-height:1.65; color:#d2e0e3;">
        ${bodyHtml}
      </div>
      <hr style="border:none; border-top:1px solid #ffffff1a; margin:24px 0 16px;" />
      <p style="margin:0; font-size:11px; color:#8ba0a5;">
        Thamel, Kathmandu 44600, Nepal · Govt. Regd. 58177/068/069<br/>
        If you did not trigger this request, secure your account immediately or contact support.
      </p>
    </div>
  </div>`;
}

export async function sendVerificationEmail(params: {
  to: string;
  fullName: string;
  rawToken: string;
}): Promise<void> {
  const verifyUrl = `${getSiteOrigin()}/verify-email?token=${encodeURIComponent(
    params.rawToken
  )}`;
  const subject = "Verify your email — Nepal Society Treks";
  const text = `Hello ${params.fullName},\n\nVerify your email address by visiting:\n${verifyUrl}\n\nThis link expires in 30 minutes and can be used once.`;
  const html = wrapEmailHtml(
    "Confirm Your Traveler Account",
    `<p>Namaste ${escapeHtml(params.fullName)},</p>
     <p>Click the button below to verify your email address and activate your Nepal Society Treks traveler portal. Past bookings or inquiries linked to your email will appear inside once verified.</p>
     <p style="margin:24px 0;">
       <a href="${verifyUrl}" style="display:inline-block; background:#d99f38; color:#071317; font-weight:700; text-decoration:none; padding:12px 24px; border-radius:8px;">Verify Email Address</a>
     </p>
     <p style="font-size:12px; color:#9bb0b5;">Or copy this link into your browser (expires in 30 minutes):<br/>${escapeHtml(verifyUrl)}</p>`
  );

  await sendEmailMessage({
    to: params.to,
    subject,
    html,
    text,
    previewUrl: verifyUrl,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  rawToken: string;
  portal: "admin" | "customer";
}): Promise<void> {
  const path =
    params.portal === "admin" ? "/admin/reset-password" : "/reset-password";
  const resetUrl = `${getSiteOrigin()}${path}?token=${encodeURIComponent(
    params.rawToken
  )}`;
  const subject =
    params.portal === "admin"
      ? "Admin Password Reset Request — Nepal Society Treks"
      : "Reset your password — Nepal Society Treks";
  const text = `Hello ${params.name},\n\nUse this single-use link to set a new passphrase (expires in 30 minutes):\n${resetUrl}\n\nAll active sessions will be signed out after your passphrase changes.`;
  const html = wrapEmailHtml(
    "Password Reset Request",
    `<p>Hello ${escapeHtml(params.name)},</p>
     <p>A password reset was requested for your account. Use the button below to choose a new passphrase (minimum 12 characters). All active sessions will be signed out automatically once changed.</p>
     <p style="margin:24px 0;">
       <a href="${resetUrl}" style="display:inline-block; background:#d99f38; color:#071317; font-weight:700; text-decoration:none; padding:12px 24px; border-radius:8px;">Reset Passphrase</a>
     </p>
     <p style="font-size:12px; color:#9bb0b5;">Expires in 30 minutes. Link:<br/>${escapeHtml(resetUrl)}</p>`
  );

  await sendEmailMessage({
    to: params.to,
    subject,
    html,
    text,
    previewUrl: resetUrl,
  });
}

export async function sendSecurityAlertEmail(params: {
  to: string;
  name: string;
  eventTitle: string;
  details: string;
}): Promise<void> {
  const subject = `Security Alert: ${params.eventTitle} — Nepal Society Treks`;
  const text = `Hello ${params.name},\n\nSecurity notification: ${params.eventTitle}\n${params.details}\n\nIf this wasn't you, reset your passphrase and log out of all devices immediately.`;
  const html = wrapEmailHtml(
    escapeHtml(params.eventTitle),
    `<p>Hello ${escapeHtml(params.name)},</p>
     <p>${escapeHtml(params.details)}</p>
     <p style="margin-top:18px; color:#f3c87c;">If you did not perform this action, change your passphrase and revoke all active sessions immediately.</p>`
  );

  await sendEmailMessage({
    to: params.to,
    subject,
    html,
    text,
  });
}

export async function sendTripInquiryEmails(params: {
  officeEmail: string;
  reference: string;
  fullName: string;
  email: string;
  phone?: string | null;
  routeName?: string | null;
  preferredDate?: string | null;
  groupSize?: number | null;
  message?: string | null;
}): Promise<void> {
  const tripLabel = params.routeName?.trim() || "Nepal Society Treks";
  const dateLabel = params.preferredDate?.trim() || "Flexible date";
  const groupLabel =
    params.groupSize && params.groupSize > 0
      ? `${params.groupSize} ${params.groupSize === 1 ? "guest" : "guests"}`
      : "Not specified";
  const phoneLabel = params.phone?.trim() || "Not provided";
  const notesLabel = params.message?.trim() || "None provided";

  const officeSubject = `New Trip Enquiry (${params.reference}) — ${tripLabel}`;
  const officeText = [
    `Reference: ${params.reference}`,
    `Traveler Name: ${params.fullName}`,
    `Email: ${params.email}`,
    `Phone / WhatsApp: ${phoneLabel}`,
    `Trip: ${tripLabel}`,
    `Preferred Date: ${dateLabel}`,
    `Group Size: ${groupLabel}`,
    `Message: ${notesLabel}`,
  ].join("\n");

  const officeHtml = wrapEmailHtml(
    `New Trip Enquiry · ${escapeHtml(params.reference)}`,
    `<p>A traveler submitted a trip enquiry via the website booking card:</p>
     <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:13px;">
       <tr><td style="padding:6px 0; color:#8ba0a5; width:140px;">Reference</td><td style="padding:6px 0; color:#ffffff; font-weight:600;">${escapeHtml(params.reference)}</td></tr>
       <tr><td style="padding:6px 0; color:#8ba0a5;">Traveler Name</td><td style="padding:6px 0; color:#ffffff;">${escapeHtml(params.fullName)}</td></tr>
       <tr><td style="padding:6px 0; color:#8ba0a5;">Email</td><td style="padding:6px 0; color:#ffffff;">${escapeHtml(params.email)}</td></tr>
       <tr><td style="padding:6px 0; color:#8ba0a5;">Phone / WhatsApp</td><td style="padding:6px 0; color:#ffffff;">${escapeHtml(phoneLabel)}</td></tr>
       <tr><td style="padding:6px 0; color:#8ba0a5;">Trip</td><td style="padding:6px 0; color:#ffffff; font-weight:600;">${escapeHtml(tripLabel)}</td></tr>
       <tr><td style="padding:6px 0; color:#8ba0a5;">Preferred Date</td><td style="padding:6px 0; color:#ffffff;">${escapeHtml(dateLabel)}</td></tr>
       <tr><td style="padding:6px 0; color:#8ba0a5;">Group Size</td><td style="padding:6px 0; color:#ffffff;">${escapeHtml(groupLabel)}</td></tr>
     </table>
     <p style="margin:12px 0 4px; color:#e8b765; font-size:12px; text-transform:uppercase; letter-spacing:1px;">Message</p>
     <p style="margin:0; white-space:pre-line; color:#f4f7f8;">${escapeHtml(notesLabel)}</p>`
  );

  const travelerSubject = `We received your enquiry (${params.reference}) — Nepal Society Treks`;
  const travelerText = [
    `Namaste ${params.fullName},`,
    "",
    `Thank you for contacting Nepal Society Treks regarding ${tripLabel}.`,
    `Reference: ${params.reference}`,
    `Preferred Date: ${dateLabel}`,
    `Group Size: ${groupLabel}`,
    "",
    `Our Kathmandu specialists have received your message and will reply shortly at ${params.email}.`,
  ].join("\n");

  const travelerHtml = wrapEmailHtml(
    "We Received Your Trip Enquiry",
    `<p>Namaste ${escapeHtml(params.fullName)},</p>
     <p>Thank you for reaching out to Nepal Society Treks regarding <strong>${escapeHtml(tripLabel)}</strong>. Our Kathmandu planning team has received your enquiry and will respond shortly.</p>
     <div style="margin:18px 0; padding:14px 16px; background:#071317; border:1px solid #c59a4a44; border-radius:8px; font-size:13px;">
       <p style="margin:0 0 6px;"><strong>Reference:</strong> ${escapeHtml(params.reference)}</p>
       <p style="margin:0 0 6px;"><strong>Preferred Date:</strong> ${escapeHtml(dateLabel)}</p>
       <p style="margin:0;"><strong>Group Size:</strong> ${escapeHtml(groupLabel)}</p>
     </div>
     <p style="font-size:12px; color:#9bb0b5;">You can reply directly to ${escapeHtml(params.officeEmail)} with any additional route notes or questions.</p>`
  );

  await Promise.all([
    sendEmailMessage({
      to: params.officeEmail,
      replyTo: params.email,
      subject: officeSubject,
      html: officeHtml,
      text: officeText,
    }),
    sendEmailMessage({
      to: params.email,
      subject: travelerSubject,
      html: travelerHtml,
      text: travelerText,
    }),
  ]);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
