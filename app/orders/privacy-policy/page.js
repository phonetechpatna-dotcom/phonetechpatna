
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata(
  '/orders/privacy-policy',
  'Privacy Policy | Phone Tech',
  'Learn how Phone Tech collects, uses and protects your personal information.',
);

const sections = [
  {
    title: '1. Information We Collect',
    content:
      'When you use Phone Tech, we may collect your name, email address, mobile number, delivery address, device details, order information and transaction details, depending on the services you use.',
  },
  {
    title: '2. How We Use Your Information',
    content:
      'Your information may be used to process orders, provide device quotations, manage customer accounts, communicate order updates, provide customer support and improve our website and services.',
  },
  {
    title: '3. Account and OTP Verification',
    content:
      'We may use your registered mobile number or email address to verify your identity and support secure account access. You should never share your password or verification codes with unauthorized individuals.',
  },
  {
    title: '4. Payment Information',
    content:
      'When making a purchase, payment information may be processed by the applicable payment service provider. Customers should review the privacy policies of their payment providers.',
  },
  {
    title: '5. Cookies and Website Usage',
    content:
      'Our website may use cookies and similar technologies to maintain login sessions, remember preferences, support shopping cart functionality and improve the browsing experience.',
  },
  {
    title: '6. Data Security',
    content:
      'We aim to implement appropriate technical and organizational measures to protect personal information from unauthorized access, misuse, alteration and disclosure.',
  },
  {
    title: '7. Third-Party Services',
    content:
      'Information may be shared with relevant service providers when necessary for payment processing, delivery, authentication, website hosting and customer support.',
  },
  {
    title: '8. Data Retention',
    content:
      'Personal information may be retained for as long as necessary to provide our services, maintain transaction records, resolve disputes and comply with applicable legal obligations.',
  },
  {
    title: '9. Your Privacy Rights',
    content:
      'Subject to applicable law, you may request access to your personal information, correction of inaccurate information or deletion of information where legally permitted.',
  },
  {
    title: '10. Changes to This Privacy Policy',
    content:
      'Phone Tech may update this Privacy Policy to reflect changes in its services, business practices or applicable legal requirements. Updated information will be published on this page.',
  },
  {
    title: '11. Contact Us',
    content:
      'If you have questions about this Privacy Policy or the handling of your personal information, please contact Phone Tech through the customer support details available on our website.',
  },
];

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-[#0d0d0d] text-white">

      {/* PAGE HEADER */}

      <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-r from-brand/10 to-[#0d0d0d]">

        <div className="mx-auto max-w-6xl px-[5%] py-12 md:py-16">

          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition-colors hover:text-brand-light"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>

          <div className="mb-5 grid size-16 place-items-center rounded-2xl border border-brand/30 bg-brand/10 text-brand-light">
            <ShieldCheck size={32} />
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand-light">
            Phone Tech Legal
          </p>

          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            Privacy <span className="text-brand-light">Policy</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400 md:text-base">
            Learn how we handle your personal information
            when you browse, buy or sell devices on Phone Tech.
          </p>

        </div>

      </div>

      {/* MAIN CONTENT */}

      <div className="mx-auto max-w-6xl px-[5%] py-10 md:py-14">

        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 md:p-10">

          <p className="mb-8 border-b border-white/10 pb-8 leading-8 text-zinc-400">
            Welcome to Phone Tech. This Privacy Policy
            explains how personal information may be
            collected, used and protected when you access
            our website and services.
          </p>

          <div className="space-y-8">

            {sections.map((section) => (
              <section key={section.title}>

                <h2 className="mb-3 text-xl font-bold text-white">
                  {section.title}
                </h2>

                <p className="text-sm leading-8 text-zinc-400 md:text-base">
                  {section.content}
                </p>

              </section>
            ))}

          </div>

          <div className="mt-10 border-t border-white/10 pt-6">

            <Link
              href="/terms-and-conditions"
              className="font-medium text-brand-light hover:underline"
            >
              Read our Terms &amp; Conditions
            </Link>

          </div>

        </div>

      </div>

      {/* BOTTOM SECTION */}

      <div className="border-t border-white/10 px-5 py-6 text-center">

        <p className="text-xs text-zinc-400">
          © {new Date().getFullYear()} Phone Tech.
          All rights reserved.
        </p>

        <Link
          href="/"
          className="mt-3 inline-block text-sm text-brand-light hover:underline"
        >
          Return to Homepage
        </Link>

      </div>

    </main>
  );
}
