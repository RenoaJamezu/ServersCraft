
import {
  AlertCircle,
  LoaderCircle,
  Send,
  Server,
  X,
} from "lucide-react";
import type { FormEvent } from "react";
import {
  APPLICATION_INPUT_CLASS_NAME,
  formatFee,
  type ApplicationForm,
  type ApplicationQuestion,
  type ApplicationAnswers,
  type ServerRecord,
} from "../utils/discoveryHelpers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type ApplicationModalProps = {
  server: ServerRecord;
  form: ApplicationForm;
  setForm: React.Dispatch<React.SetStateAction<ApplicationForm>>;
  submitting: boolean;
  actionError: string;
  questions: ApplicationQuestion[];
  questionsLoading: boolean;
  questionsError: unknown;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

function updateAnswer(
  current: ApplicationForm,
  questionId: string,
  answer: ApplicationAnswers[string] | undefined,
): ApplicationForm {
  const answers = { ...current.answers };

  if (answer === undefined) {
    delete answers[questionId];
  } else {
    answers[questionId] = answer;
  }

  return { ...current, answers };
}

export default function ApplicationModal({
  server,
  form,
  setForm,
  submitting,
  actionError,
  questions,
  questionsLoading,
  questionsError,
  onClose,
  onSubmit,
}: ApplicationModalProps) {
  useBodyScrollLock(true);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-title"
        className="my-auto w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/40"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-400">
              SERVER APPLICATION
            </p>

            <h2
              id="application-title"
              className="mt-1 truncate text-lg font-semibold text-white"
            >
              Apply to {server.name}
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Submit your details for the server owner to review.
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close application form"
            className="ml-3 shrink-0 rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-white disabled:opacity-40"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
            <div>
              <p className="text-xs text-zinc-500">
                Monthly membership fee
              </p>

              <p className="mt-1 text-lg font-semibold text-white">
                {Number(server.monthly_fee) === 0
                  ? "Free"
                  : formatFee(
                    Number(server.monthly_fee),
                    server.currency_code,
                  )}
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
              <Server size={19} />
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="minecraft-username"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Minecraft username
              <span className="ml-1 text-red-400">*</span>
            </label>

            <input
              id="minecraft-username"
              required
              maxLength={32}
              value={form.minecraftUsername}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  minecraftUsername: event.target.value,
                }))
              }
              placeholder="Your Minecraft username"
              className={APPLICATION_INPUT_CLASS_NAME}
            />

            <p className="mt-1.5 text-xs text-zinc-600">
              Enter the username you use in Minecraft.
            </p>
          </div>

          <div>
            <label
              htmlFor="minecraft-edition"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Minecraft edition
              <span className="ml-1 text-red-400">*</span>
            </label>

            <select
              id="minecraft-edition"
              required
              value={form.minecraftEdition}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  minecraftEdition: event.target.value as
                    | "java"
                    | "bedrock"
                    | "",
                }))
              }
              className={APPLICATION_INPUT_CLASS_NAME}
            >
              <option value="" disabled>
                Select your Minecraft edition
              </option>
              <option value="java">Java Edition</option>
              <option value="bedrock">Bedrock Edition</option>
            </select>

            <p className="mt-1.5 text-xs text-zinc-600">
              Select the edition you use to join this server.
            </p>
          </div>

          <div>
            <label
              htmlFor="discord-username"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Discord username{" "}
              <span className="font-normal text-zinc-500">(optional)</span>
            </label>

            <input
              id="discord-username"
              maxLength={100}
              value={form.discordUsername}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  discordUsername: event.target.value,
                }))
              }
              placeholder="Your Discord username"
              className={APPLICATION_INPUT_CLASS_NAME}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label
                htmlFor="application-message"
                className="block text-sm font-medium text-zinc-300"
              >
                Message{" "}
                <span className="font-normal text-zinc-500">(optional)</span>
              </label>

              <span className="text-xs text-zinc-600">
                {form.message.length}/1000
              </span>
            </div>

            <textarea
              id="application-message"
              rows={4}
              maxLength={1000}
              value={form.message}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  message: event.target.value,
                }))
              }
              placeholder="Tell the server owner a little about yourself..."
              className={`${APPLICATION_INPUT_CLASS_NAME} resize-y`}
            />
          </div>

          {questionsLoading && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-sm text-zinc-400"
            >
              <LoaderCircle size={16} className="animate-spin" />
              Loading application questions...
            </div>
          )}

          {Boolean(questionsError) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>
                Unable to load this server&apos;s application questions. Close
                this form and try again.
              </span>
            </div>
          )}

          {!questionsLoading &&
            !questionsError &&
            questions.map((question, index) => {
              const answer = form.answers[question.question_id];
              const fieldId = `application-question-${question.question_id}`;

              return (
                <div
                  key={question.question_id}
                  className="border-t border-zinc-800 pt-5"
                >
                  <div className="mb-2">
                    <label
                      htmlFor={
                        question.question_type === "multiple_choice"
                          ? undefined
                          : fieldId
                      }
                      className="block text-sm font-medium text-zinc-300"
                    >
                      {index + 1}. {question.prompt}
                      {question.is_required ? (
                        <span className="ml-1 text-red-400">*</span>
                      ) : (
                        <span className="ml-2 font-normal text-zinc-500">
                          (optional)
                        </span>
                      )}
                    </label>

                    {question.description && (
                      <p className="mt-1 text-xs leading-5 text-zinc-500">
                        {question.description}
                      </p>
                    )}
                  </div>

                  {question.question_type === "short_answer" && (
                    <input
                      id={fieldId}
                      type="text"
                      maxLength={2000}
                      required={question.is_required}
                      value={typeof answer === "string" ? answer : ""}
                      onChange={(event) =>
                        setForm((current) =>
                          updateAnswer(
                            current,
                            question.question_id,
                            event.target.value,
                          ),
                        )
                      }
                      placeholder="Your answer"
                      className={APPLICATION_INPUT_CLASS_NAME}
                    />
                  )}

                  {question.question_type === "long_answer" && (
                    <textarea
                      id={fieldId}
                      rows={4}
                      maxLength={2000}
                      required={question.is_required}
                      value={typeof answer === "string" ? answer : ""}
                      onChange={(event) =>
                        setForm((current) =>
                          updateAnswer(
                            current,
                            question.question_id,
                            event.target.value,
                          ),
                        )
                      }
                      placeholder="Write your answer..."
                      className={`${APPLICATION_INPUT_CLASS_NAME} resize-y`}
                    />
                  )}

                  {question.question_type === "single_choice" && (
                    <div className="space-y-2">
                      {question.options.map((option, optionIndex) => (
                        <label
                          key={`${question.question_id}-${optionIndex}`}
                          className="flex cursor-pointer items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-3 text-sm text-zinc-300 transition hover:border-zinc-700"
                        >
                          <input
                            type="radio"
                            name={fieldId}
                            value={option}
                            required={
                              question.is_required && optionIndex === 0
                            }
                            checked={answer === option}
                            onChange={() =>
                              setForm((current) =>
                                updateAnswer(
                                  current,
                                  question.question_id,
                                  option,
                                ),
                              )
                            }
                            className="h-4 w-4 accent-emerald-400"
                          />

                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {question.question_type === "multiple_choice" && (
                    <div className="space-y-2">
                      {question.options.map((option, optionIndex) => {
                        const selectedOptions = Array.isArray(answer)
                          ? answer
                          : [];

                        const checked = selectedOptions.includes(option);

                        return (
                          <label
                            key={`${question.question_id}-${optionIndex}`}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-3 text-sm text-zinc-300 transition hover:border-zinc-700"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const nextAnswer = checked
                                  ? selectedOptions.filter(
                                    (value) => value !== option,
                                  )
                                  : [...selectedOptions, option];

                                setForm((current) =>
                                  updateAnswer(
                                    current,
                                    question.question_id,
                                    nextAnswer.length > 0
                                      ? nextAnswer
                                      : undefined,
                                  ),
                                );
                              }}
                              className="h-4 w-4 rounded accent-emerald-400"
                            />

                            <span>{option}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {question.question_type === "yes_no" && (
                    <div className="flex flex-wrap gap-3">
                      {[
                        { label: "Yes", value: true },
                        { label: "No", value: false },
                      ].map((option) => (
                        <label
                          key={option.label}
                          className="flex min-w-24 cursor-pointer items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-sm text-zinc-300 transition hover:border-zinc-700"
                        >
                          <input
                            type="radio"
                            name={fieldId}
                            value={String(option.value)}
                            required={
                              question.is_required && option.value
                            }
                            checked={answer === option.value}
                            onChange={() =>
                              setForm((current) =>
                                updateAnswer(
                                  current,
                                  question.question_id,
                                  option.value,
                                ),
                              )
                            }
                            className="h-4 w-4 accent-emerald-400"
                          />

                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                submitting || questionsLoading || Boolean(questionsError)
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Submit application
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
