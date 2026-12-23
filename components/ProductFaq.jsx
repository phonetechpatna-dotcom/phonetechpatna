import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useStoreSettings } from './StoreSettings';

const categoryNames = {
  Smartphones: 'phones',
  Tablets: 'tablets',
  Audio: 'audio devices',
  Accessories: 'accessories',
};

function FaqItem({ question, answer, summaryRef }) {
  return (
    <details className="group border-b border-zinc-200">
      <summary
        ref={summaryRef}
        className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-bold leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand sm:text-base [&::-webkit-details-marker]:hidden"
      >
        <span className="min-w-0 break-words">
          {question}
        </span>

        <ChevronDown
          size={20}
          className="shrink-0 text-zinc-600 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <p className="pb-4 pr-7 text-sm leading-relaxed text-zinc-600">
        {answer}
      </p>
    </details>
  );
}

export default function ProductFaq({ product }) {
  const { warranty_text: warranty } = useStoreSettings();
  const [showMore, setShowMore] = useState(false);
  const firstAdditionalQuestion = useRef(null);

  const category = categoryNames[product.category] || 'devices';
  const inStock = Number(product.stock) > 0;

  useEffect(() => {
    if (showMore) firstAdditionalQuestion.current?.focus();
  }, [showMore]);

  const generalQuestions = [
    [
      `What does refurbished mean for ${category}?`,
      'A refurbished item has been inspected, cleaned, and prepared for resale. Some items may also have been repaired. The condition grade describes visible wear.',
    ],
    [
      `Are refurbished ${category} reliable?`,
      'Reliability depends on the individual item and its condition. Review the listing and check whether warranty coverage applies to your item.',
    ],
    [
      `How do refurbished ${category} differ from used ones?`,
      'Used describes previous ownership. Refurbished usually indicates that the item was inspected and prepared for resale. Review the listing for details about the individual item.',
    ],
    [
      `Why can refurbished ${category} cost less than new ones?`,
      'Previous ownership, cosmetic wear, and the age of the model can reduce the price. Compare the listed condition and configuration when deciding which item to buy.',
    ],
  ];

  const additionalQuestions = [
    [
      'Does Phone Tech offer a warranty?',
      warranty,
    ],
    [
      'How can I check delivery?',
      'Enter your six-digit PIN code in Check delivery above. If coverage needs confirmation, use the contact link shown there.',
    ],
    [
      'How do I pay for my order?',
      'Add the item to your cart and sign in to place the order online. Payment is handled offline.',
    ],
  ];

  const productQuestions = [
    [
      `What condition is ${product.name} listed in?`,
      `This item is listed in ${product.condition} condition. See Grade Explained above for the typical signs of wear for this grade.`,
    ],
    [
      `Is ${product.name} in stock?`,
      inStock
        ? 'This configuration is currently in stock.'
        : 'This configuration is currently out of stock. You can check the product options for other configurations when available.',
    ],
  ];

  if (product.storage || product.color) {
    const configuration = [
      product.storage && `${product.storage} storage`,
      product.color && `${product.color} color`,
    ]
      .filter(Boolean)
      .join(' and ');

    productQuestions.push([
      `Which configuration of ${product.name} is shown?`,
      `This listing shows the ${configuration} option. Other configurations appear under Product options when available.`,
    ]);
  }

  return (
    <div className="min-w-0 space-y-8 rounded-2xl border border-zinc-200 bg-white p-4 sm:col-span-2 sm:p-6">
      <section aria-labelledby="product-faq-heading">
        <h2
          id="product-faq-heading"
          className="mb-3 text-xl font-black tracking-tight"
        >
          Frequently Asked Questions
        </h2>

        {generalQuestions.map(([question, answer]) => (
          <FaqItem
            key={question}
            question={question}
            answer={answer}
          />
        ))}

        <div
          id="additional-product-faqs"
          hidden={!showMore}
        >
          {additionalQuestions.map(
            ([question, answer], index) => (
              <FaqItem
                key={question}
                question={question}
                answer={answer}
                summaryRef={
                  index === 0
                    ? firstAdditionalQuestion
                    : undefined
                }
              />
            )
          )}
        </div>

        {!showMore && (
          <button
            type="button"
            aria-expanded={showMore}
            aria-controls="additional-product-faqs"
            onClick={() => setShowMore(true)}
            className="mx-auto mt-2 block min-h-11 rounded-lg px-4 text-sm font-bold text-brand-dark hover:bg-brand-soft"
          >
            Load More FAQs
          </button>
        )}
      </section>

      <section aria-labelledby="selected-product-faq-heading">
        <h2
          id="selected-product-faq-heading"
          className="mb-3 break-words text-xl font-black tracking-tight"
        >
          Questions about {product.name}
        </h2>

        {productQuestions.map(([question, answer]) => (
          <FaqItem
            key={question}
            question={question}
            answer={answer}
          />
        ))}
      </section>
    </div>
  );
}