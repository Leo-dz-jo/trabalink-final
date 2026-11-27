import { Email } from "@convex-dev/auth/providers/Email";
import { RandomReader, generateRandomString } from "@oslojs/crypto/random";

const EMAILJS_ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

export const emailOtp = Email({
  id: "email-otp",
  maxAge: 60 * 10, // 10 minutes
  async generateVerificationToken() {
    const random: RandomReader = {
      read(bytes: Uint8Array) {
        crypto.getRandomValues(bytes);
      },
    };
    return generateRandomString(random, "0123456789", 6);
  },
  async sendVerificationRequest({ identifier: email, token }) {
    const config = readConfig();

    let response: Response;
    try {
      response = await fetch(EMAILJS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: config.serviceId,
          template_id: config.templateId,
          user_id: config.publicKey,
          accessToken: config.privateKey,
          template_params: {
            to_email: email,
            to_name: email.split("@")[0],
            from_name: "Trabalink",
            app_name: "Trabalink",
            reply_to: "",
            subject: "Your Trabalink verification code",
            message: [
              `Your Trabalink verification code is ${token}.`,
              "It expires in 10 minutes. If you did not request it, you can ignore this email.",
            ].join("\n"),
            otp: token,
          },
        }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not send the verification code: ${message}`);
    }

    if (!response.ok) {
      // Log the provider's reason server-side; keep the client message generic.
      const detail = await response.text().catch(() => "");
      console.error(`[Trabalink] EmailJS rejected the request (${response.status}): ${detail}`);
      throw new Error(`Could not send the verification code (HTTP ${response.status}).`);
    }
  },
});

// Server-side EmailJS credentials live in the Convex deployment environment,
// never in the client bundle. The private key is only required when
// "Use Private Key" is enabled under EmailJS > Account > Security.
function readConfig() {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;
  if (!serviceId || !templateId || !publicKey) {
    throw new Error(
      "Email delivery is not configured. Set EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID and EMAILJS_PUBLIC_KEY on the Convex deployment.",
    );
  }
  return { serviceId, templateId, publicKey, privateKey };
}
