
'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

const questions = [
  {
    id: 'calls',
    title: 'Are you able to make and receive calls?',
    description:
      'Check your device for cellular network connectivity issues.',
  },
  {
    id: 'touch',
    title: "Is your device's touch screen working properly?",
    description:
      'Check the touch screen functionality of your phone.',
  },
  {
    id: 'originalScreen',
    title: "Is your phone's screen original?",
    description:
      'Pick Yes if the screen was never changed or was replaced by an authorized service center. Pick No if it was replaced at a local shop.',
  },
];

export default function DeviceConditionForm({
  model,
  initialAnswers,
  onBack,
  onContinue,
}) {
  const [answers, setAnswers] = useState(
    initialAnswers ?? {}
  );

  const isComplete = questions.every(
    (question) =>
      typeof answers[question.id] === 'boolean'
  );

  function handleContinue(event) {
    event.preventDefault();

    if (!isComplete) return;

    onContinue({
      device: model.device,
      answers,
    });
  }

  return (
    <div className="mx-auto max-w-3xl bg-white px-3 py-5 sm:px-8">

      <button
        type="button"
        onClick={onBack}
        className="mb-6 flex min-h-11 items-center gap-2 text-sm font-bold text-brand-dark"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="mb-10 text-center">

        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand-dark">
          Step 1 of 3
        </p>

        <h1
          id="device-condition-heading"
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          Tell us more about your device?
        </h1>

        <p className="mt-4 text-base leading-relaxed text-zinc-500">
          Please answer a few questions about your device.
        </p>

        <p className="mt-3 font-bold text-brand-dark">
          {model.device}
        </p>

      </div>

      <div className="mb-8 flex gap-2">
        <div className="h-1.5 flex-1 rounded-full bg-brand" />
        <div className="h-1.5 flex-1 rounded-full bg-zinc-200" />
        <div className="h-1.5 flex-1 rounded-full bg-zinc-200" />
      </div>

      <form onSubmit={handleContinue}>

        <div className="space-y-10 pb-8">

          {questions.map((question) => (
            <fieldset key={question.id}>

              <legend className="text-lg font-bold leading-relaxed text-zinc-900">
                {question.title}
              </legend>

              <p className="mb-5 mt-3 text-base leading-relaxed text-zinc-500">
                {question.description}
              </p>

              <div className="grid gap-4">

                {[
                  { label: 'Yes', value: true },
                  { label: 'No', value: false },
                ].map((option) => (
                  <label
                    key={option.label}
                    className={`flex min-h-14 cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-all ${
                      answers[question.id] === option.value
                        ? 'border-brand bg-brand-soft'
                        : 'border-zinc-200 bg-zinc-50 hover:border-brand'
                    }`}
                  >

                    <input
                      type="radio"
                      name={question.id}
                      value={String(option.value)}
                      checked={
                        answers[question.id] === option.value
                      }
                      onChange={() =>
                        setAnswers((previous) => ({
                          ...previous,
                          [question.id]: option.value,
                        }))
                      }
                      className="size-5 accent-amber-600"
                      required
                    />

                    <span className="text-base font-medium">
                      {option.label}
                    </span>

                  </label>
                ))}

              </div>

            </fieldset>
          ))}

        </div>

        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-zinc-200 bg-white py-4 sm:bottom-0">

          <button
            type="submit"
            disabled={!isComplete}
            className="btn-primary flex min-h-14 w-full items-center justify-center gap-3 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue
            <ArrowRight size={20} />
          </button>

        </div>

      </form>

    </div>
  );
}
