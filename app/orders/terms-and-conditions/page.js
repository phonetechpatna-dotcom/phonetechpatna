
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';

import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata(
  '/orders/terms-and-conditions',
  'Terms & Conditions | Phone Tech',
  'Read the terms and conditions for buying and selling devices on Phone Tech.',
);

const sections = [
  {
    title: '1. Acceptance of Terms',
    content:
      'These Terms and Conditions govern your use of the Phone Tech website and its services. Please read these terms carefully before using our services or placing an order.',
  },
  {
    title: '2. Website Usage',
    content:
      'Users must provide accurate information and use the website for lawful purposes. Fraudulent activities, unauthorized access and interference with website operations are prohibited.',
  },
  {
    title: '3. Customer Accounts',
    content:
      'Customers are responsible for maintaining the confidentiality of their account credentials and verification codes. Please notify Phone Tech if you suspect unauthorized access to your account.',
  },
  {
    title: '4. Buying Devices',
    content:
      'Product purchases are subject to availability, displayed pricing and applicable purchase conditions. Customers should review device specifications, condition, accessories and warranty information before placing an order.',
  },
  {
    title: '5. Selling Devices',
    content:
      'Customers must have the legal right to sell their devices. Initial quotations may be revised following inspection of the actual device condition, functionality and submitted information.',
  },
  {
    title: '6. Device Condition and Grading',
    content:
      'Refurbished and pre-owned devices may have different cosmetic and functional conditions. Customers should review the product description and device grading information before completing a purchase.',
  },
  {
    title: '7. Pricing and Payments',
    content:
      'Customers should review product prices, applicable charges and payment details before confirming an order. Pricing and promotional offers may change subject to applicable law and confirmed purchase conditions.',
  },
  {
    title: '8. Shipping and Delivery',
    content:
      'Delivery availability and estimated timelines may depend on the customer location, product availability and logistics arrangements. Customers must provide accurate delivery information.',
  },
  {
    title: '9. Cancellation, Returns and Refunds',
    content:
      'Order cancellations, returns and refunds are subject to the applicable purchase conditions and consumer protection laws. Customers should review the specific return and refund terms before purchasing a device.',
  },
  {
    title: '10. Product Warranty',
    content:
      'Warranty coverage, where available, depends on the specific product and the warranty conditions provided at the time of purchase. Customers should review the applicable coverage and exclusions.',
  },
  {
    title: '11. Personal Data on Sold Devices',
    content:
      'Before selling a device, customers should back up their personal information, remove SIM cards and memory cards, sign out of personal accounts and securely erase personal data.',
  },
  {
    title: '12. Intellectual Property',
    content:
      'Website branding, logos, designs and other protected content must not be copied, reproduced or distributed without appropriate permission.',
  },
  {
    title: '13. Prohibited Activities',
    content:
      'Users must not submit stolen devices, false information, fraudulent orders or engage in activities that compromise the security or lawful operation of the website.',
  },
  {
    title: '14. Applicable Law',
    content:
      'These terms are subject to applicable laws in India. Nothing in these terms is intended to restrict consumer rights that cannot lawfully be excluded.',
  },
  {
    title: '15. Changes to Terms',
    content:
      'Phone Tech may update these Terms and Conditions to reflect changes in services, business practices or legal requirements. Updated terms will be published on this page.',
  },
  {
    title: '16. Contact Us',
    content:
      'For questions regarding purchases, device sales, warranty, returns or these Terms and Conditions, please contact Phone Tech through the customer support details available on our website.',
  },
];

export default function TermsAndConditions() {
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
            <FileText size={32} />
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand-light">
            Phone Tech Legal
          </p>

          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            Terms &amp;{' '}
            <span className="text-brand-light">
              Conditions
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400 md:text-base">
            Understand the terms for buying, selling and
            using Phone Tech products and services.
          </p>

        </div>

      </div>

      {/* MAIN CONTENT */}

      <div className="mx-auto max-w-6xl px-[5%] py-10 md:py-14">

        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 md:p-10">

          <p className="mb-8 border-b border-white/10 pb-8 leading-8 text-zinc-400">
            Welcome to Phone Tech. These Terms and
            Conditions describe the rules and requirements
            applicable to the use of our website and
            services.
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
              href="/privacy-policy"
              className="font-medium text-brand-light hover:underline"
            >
              Read our Privacy Policy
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
