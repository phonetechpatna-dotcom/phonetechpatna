import { useId, useState } from 'react';
import { CircleCheck, Layers, ScanLine } from 'lucide-react';

const grades = {
  Excellent: {
    overall: 'Very light signs of previous use.',
    screen: 'Faint hairline marks may be visible under direct light.',
    display: 'Any surface marks are typically hard to notice while the display is on.',
    body: 'Minimal wear. Look for faint marks around the edges and frequently handled areas.',
  },
  Good: {
    overall: 'Some visible wear from everyday use.',
    screen: 'Light scratches or small scuffs may be visible with the screen off.',
    display: 'Marks are generally less noticeable while the display is on.',
    body: 'Light scuffs, scratches, or small dents may be visible on the body and edges.',
  },
  Fair: {
    overall: 'More noticeable signs of previous use.',
    screen: 'Scratches and wear may be easier to see.',
    display: 'Surface marks may be noticeable against bright or dark content.',
    body: 'Expect more visible scratches, scuffs, or dents around the body and edges.',
  },
  New: {
    overall: 'Listed as unused. Check the product listing for packaging and included accessories.',
    screen: 'Signs of prior use on the screen surface are not expected.',
    display: 'Signs of wear during regular viewing are not expected.',
    body: 'Signs of handling or everyday wear are not expected.',
  },
};

const screenCategories = [
  'Smartphones',
  'Smartwatches',
  'Tablets',
];

function GradePoint({ label, children }) {
  return (
    <div className="relative pl-7 text-sm leading-relaxed sm:text-base">
      <CircleCheck
        size={18}
        className="absolute left-0 top-0.5 text-brand-dark"
        aria-hidden="true"
      />

      <dt className="inline font-bold text-ink">
        {label}
      </dt>{' '}

      <dd className="inline text-zinc-600">
        {children}
      </dd>
    </div>
  );
}

function GradeIllustration({ image, label, Icon }) {
  return (
    <figure className="flex aspect-[5/2] items-center justify-center gap-4 overflow-hidden rounded-2xl border border-amber-100 bg-gradient-to-br from-white to-brand-soft px-4 py-3 sm:gap-8">
      <img
        src={image}
        alt=""
        loading="lazy"
        width="320"
        height="260"
        className="h-full min-w-0 w-2/3 object-contain"
      />

      <figcaption className="flex shrink-0 flex-col items-center gap-2 text-xs font-bold text-zinc-800">
        <span className="grid size-10 place-items-center rounded-full border border-amber-200 bg-white text-brand-dark sm:size-12">
          <Icon size={20} aria-hidden="true" />
        </span>

        {label}
      </figcaption>
    </figure>
  );
}

export default function ProductGradeGuide({ product }) {
  const id = useId();

  const listedGrade = Object.keys(grades).find(
    (grade) =>
      grade.toLowerCase() ===
      product.condition?.trim().toLowerCase()
  );

  const [selectedGrade, setSelectedGrade] = useState(
    listedGrade || 'Excellent'
  );

  const grade = grades[selectedGrade];

  const hasScreen = screenCategories.includes(
    product.category
  );

  const choices = Object.keys(grades).filter(
    (name) => name !== 'New' || listedGrade === 'New'
  );

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 sm:col-span-2 sm:p-6"
    >
      <h2
        id={`${id}-heading`}
        className="text-xl font-black tracking-tight"
      >
        Grade Explained
      </h2>

      <p
        id={`${id}-intro`}
        className="mt-2 text-sm text-zinc-600"
      >
        This item is listed as{' '}
        <strong className="text-ink">
          {product.condition}
        </strong>
        . Compare typical cosmetic wear by grade.
      </p>

      <fieldset
        aria-describedby={`${id}-intro`}
        className="mt-4 min-w-0"
      >
        <legend className="sr-only">
          Compare condition grades
        </legend>

        <div className="flex flex-wrap gap-2">
          {choices.map((name) => (
            <label
              key={name}
              className="min-w-0 flex-1 sm:flex-none"
            >
              <input
                type="radio"
                name={`${id}-grade`}
                value={name}
                checked={selectedGrade === name}
                onChange={() => setSelectedGrade(name)}
                aria-controls={`${id}-details`}
                className="peer sr-only"
              />

              <span className="grid min-h-11 cursor-pointer place-items-center rounded-lg border border-zinc-200 bg-white px-1 text-center text-xs font-bold text-zinc-700 peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand sm:min-w-28 sm:px-4 sm:text-sm">
                {name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div
        id={`${id}-details`}
        aria-live="polite"
        className="mt-5 space-y-4"
      >
        <dl>
          <GradePoint label="Overall">
            {grade.overall}
          </GradePoint>
        </dl>

        <div
          className={`grid gap-4 ${
            hasScreen
              ? 'sm:grid-cols-2 sm:gap-6'
              : 'sm:max-w-lg'
          }`}
        >
          {hasScreen && (
            <div className="space-y-3">
              <dl className="space-y-3">
                <GradePoint label="Screen glass">
                  {grade.screen}
                </GradePoint>

                <GradePoint label="Display">
                  {grade.display}
                </GradePoint>
              </dl>

              <GradeIllustration
                image={product.image}
                label="Screen"
                Icon={ScanLine}
              />
            </div>
          )}

          <div className="space-y-3">
            <dl>
              <GradePoint label="Body">
                {grade.body}
              </GradePoint>
            </dl>

            <GradeIllustration
              image={product.image}
              label="Body and edges"
              Icon={Layers}
            />
          </div>
        </div>
      </div>
    </section>
  );
}