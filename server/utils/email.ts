import sgMail from "@sendgrid/mail";

// Email verification code generator and validator
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getVerificationCodeExpiry(): number {
  // Code expires in 15 minutes
  return Date.now() + 15 * 60 * 1000;
}

export async function sendVerificationEmail(email: string, code: string): Promise<void> {
  // If SendGrid API key is not set, log to console (for development/testing)
  if (!process.env.SENDGRID_API_KEY) {
    console.log(`\n${"=".repeat(50)}`);
    console.log(`Verification code for ${email}: ${code}`);
    console.log(`Code expires in 15 minutes`);
    console.log(`${"=".repeat(50)}\n`);
    return;
  }

  try {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    
    await sgMail.send({
      to: email,
      from: {
        email: process.env.SENDGRID_FROM_EMAIL || "noreply@fsalart.com",
        name: "FSAL Sanat Galerisi"
      },
      replyTo: "alberayazilim@gmail.com",
      subject: "FSAL Sanat Galerisi - Email Doğrulama Kodu",
      html: `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333;">
<div style="max-width: 500px; margin: 0 auto; padding: 20px;">
<p>Merhaba,</p>
<p>FSAL Sanat Galerisi hesabınıza erişmek için kullanacağınız doğrulama kodunuz:</p>
<div style="background-color: #f5f5f5; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
<div style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #333; font-family: 'Courier New', monospace;">${code}</div>
</div>
<p>Bu kod 15 dakika içinde geçersiz olacaktır.</p>
<p>Eğer bu işlemi siz yapmadıysanız, lütfen bu e-postayı görmezden gelin.</p>
<hr style="border: none; border-top: 1px solid #e5e5e5; margin: 30px 0;">
<p style="font-size: 12px; color: #999; text-align: center;">
© FSAL Sanat Galerisi. Tüm hakları saklıdır.
</p>
</div>
</body>
</html>`,
      text: `FSAL Sanat Galerisi

Merhaba,

Email doğrulama kodunuz: ${code}

Bu kod 15 dakika içinde geçersiz olacaktır.

Eğer bu işlemi siz yapmadıysanız, bu e-postayı görmezden gelin.`,
      mailSettings: {
        sandboxMode: {
          enable: false
        }
      }
    });
    
    console.log(`Verification email sent to ${email}`);
  } catch (error) {
    console.error("Failed to send verification email:", error);
    throw new Error("Failed to send verification email");
  }
}
