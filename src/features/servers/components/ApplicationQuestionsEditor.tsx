
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Textarea } from "../../../components/ui";
import { supabase } from "../../../utils/supabase";

type QuestionType =
  | "short_answer"
  | "long_answer"
  | "single_choice"
  | "multiple_choice"
  | "yes_no";

type ApplicationQuestion = {
  question_id: string;
  prompt: string;
  description: string | null;
  question_type: QuestionType;
  is_required: boolean;
  options: string[];
  sort_order: number;
};

type QuestionDraft = {
  id: string;
  prompt: string;
  description: string;
  question_type: QuestionType;
  is_required: boolean;
  options: string[];
};

const QUESTION_TYPES: {
  value: QuestionType;
  label: string;
}[] = [
    { value: "short_answer", label: "Short answer" },
    { value: "long_answer", label: "Long answer" },
    { value: "single_choice", label: "Single choice" },
    { value: "multiple_choice", label: "Multiple choice" },
    { value: "yes_no", label: "Yes / No" },
  ];

const MAX_QUESTIONS = 15;
const MAX_OPTIONS = 10;

function createQuestion(): QuestionDraft {
  return {
    id: crypto.randomUUID(),
    prompt: "",
    description: "",
    question_type: "short_answer",
    is_required: false,
    options: [],
  };
}

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function isChoiceQuestion(type: QuestionType): boolean {
  return type === "single_choice" || type === "multiple_choice";
}

function normalizeQuestions(
  questions: ApplicationQuestion[],
): QuestionDraft[] {
  return questions.map((question) => ({
    id: question.question_id,
    prompt: question.prompt,
    description: question.description ?? "",
    question_type: question.question_type,
    is_required: question.is_required,
    options: question.options ?? [],
  }));
}

export default function ApplicationQuestionsEditor({
  serverId,
  canManage = false,
}: {
  serverId: string;
  canManage?: boolean;
}) {
  const queryClient = useQueryClient();
  const queryKey = ["server-application-questions", serverId] as const;

  const [isOpen, setIsOpen] = useState(false);
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [savedQuestions, setSavedQuestions] = useState<QuestionDraft[]>([]);

  const {
    data: fetchedQuestions = [],
    isPending,
    error,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId),
    queryFn: async (): Promise<ApplicationQuestion[]> => {
      const { data, error: rpcError } = await supabase.rpc(
        "get_server_application_questions",
        {
          p_server_id: serverId,
        },
      );

      if (rpcError) throw rpcError;

      return (data ?? []) as ApplicationQuestion[];
    },
  });

  useEffect(() => {
    const normalized = normalizeQuestions(fetchedQuestions);
    setQuestions(normalized);
    setSavedQuestions(normalized);
  }, [fetchedQuestions]);

  const hasChanges = useMemo(
    () => JSON.stringify(questions) !== JSON.stringify(savedQuestions),
    [questions, savedQuestions],
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!canManage) {
        throw new Error(
          "You don't have permission to edit application questions.",
        );
      }

      const payload = questions.map((question) => ({
        prompt: question.prompt.trim(),
        description: question.description.trim() || null,
        question_type: question.question_type,
        is_required: question.is_required,
        options: isChoiceQuestion(question.question_type)
          ? question.options.map((option) => option.trim())
          : [],
      }));

      const { error: rpcError } = await supabase.rpc(
        "save_server_application_questions",
        {
          p_server_id: serverId,
          p_questions: payload,
        },
      );

      if (rpcError) throw rpcError;
    },
    onSuccess: async () => {
      const { data, error: rpcError } = await supabase.rpc(
        "get_server_application_questions",
        {
          p_server_id: serverId,
        },
      );

      if (rpcError) {
        await queryClient.invalidateQueries({ queryKey });
      } else {
        const normalized = normalizeQuestions(
          (data ?? []) as ApplicationQuestion[],
        );

        setQuestions(normalized);
        setSavedQuestions(normalized);
        queryClient.setQueryData(queryKey, data);
      }

      toast.success("Application questions saved successfully.");
      setIsOpen(false);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saveMutation.isPending) {
        setIsOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, saveMutation.isPending]);

  function closeModal() {
    if (saveMutation.isPending) return;
    setIsOpen(false);
  }

  function updateQuestion(
    questionId: string,
    updates: Partial<QuestionDraft>,
  ) {
    if (!canManage) return;

    setQuestions((current) =>
      current.map((question) =>
        question.id === questionId ? { ...question, ...updates } : question,
      ),
    );
  }

  function addQuestion() {
    if (!canManage || questions.length >= MAX_QUESTIONS) return;

    setQuestions((current) => [...current, createQuestion()]);
  }

  function removeQuestion(questionId: string) {
    if (!canManage) return;

    setQuestions((current) =>
      current.filter((question) => question.id !== questionId),
    );
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    if (!canManage) return;

    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= questions.length) return;

    setQuestions((current) => {
      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  }

  function updateQuestionType(questionId: string, type: QuestionType) {
    if (!canManage) return;

    updateQuestion(questionId, {
      question_type: type,
      options: isChoiceQuestion(type) ? ["", ""] : [],
    });
  }

  function updateOption(
    questionId: string,
    optionIndex: number,
    value: string,
  ) {
    if (!canManage) return;

    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== questionId) return question;

        return {
          ...question,
          options: question.options.map((option, index) =>
            index === optionIndex ? value : option,
          ),
        };
      }),
    );
  }

  function addOption(questionId: string) {
    if (!canManage) return;

    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== questionId) return question;
        if (question.options.length >= MAX_OPTIONS) return question;

        return {
          ...question,
          options: [...question.options, ""],
        };
      }),
    );
  }

  function removeOption(questionId: string, optionIndex: number) {
    if (!canManage) return;

    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== questionId) return question;

        return {
          ...question,
          options: question.options.filter((_, index) => index !== optionIndex),
        };
      }),
    );
  }

  function validateQuestions(): string | null {
    if (questions.length > MAX_QUESTIONS) {
      return `You can add up to ${MAX_QUESTIONS} questions.`;
    }

    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index];
      const number = index + 1;

      if (
        question.prompt.trim().length < 2 ||
        question.prompt.trim().length > 120
      ) {
        return `Question ${number} must have a prompt between 2 and 120 characters.`;
      }

      if (question.description.length > 300) {
        return `Question ${number} description cannot exceed 300 characters.`;
      }

      if (isChoiceQuestion(question.question_type)) {
        const options = question.options.map((option) => option.trim());

        if (
          options.length < 2 ||
          options.length > MAX_OPTIONS ||
          options.some((option) => !option || option.length > 80)
        ) {
          return `Question ${number} needs 2–10 valid options, each up to 80 characters.`;
        }

        if (
          new Set(options.map((option) => option.toLowerCase())).size !==
          options.length
        ) {
          return `Question ${number} contains duplicate options.`;
        }
      }
    }

    return null;
  }

  async function saveQuestions() {
    if (!canManage || saveMutation.isPending) return;

    const validationError = validateQuestions();

    if (validationError) {
      toast.error(validationError);
      return;
    }

    await saveMutation.mutateAsync();
  }

  if (isPending) {
    return (
      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="space-y-3 p-5">
          <div className="h-4 w-44 animate-pulse rounded bg-zinc-800" />
          <div className="h-3 w-full max-w-md animate-pulse rounded bg-zinc-800" />
          <div className="h-16 animate-pulse rounded-lg bg-zinc-800/70" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="p-5">
          <h2 className="text-sm font-semibold text-zinc-100">
            Application form
          </h2>
          <p className="mt-2 text-sm text-red-400">
            {getErrorMessage(error)}
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Application form
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">
              {canManage
                ? "Customize the questions players answer when applying."
                : "View the questions players answer when applying."}
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              {questions.length} of {MAX_QUESTIONS} custom questions
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsOpen(true)}
          >
            {canManage ? "Manage questions" : "View questions"}
          </Button>
        </div>
      </section>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saveMutation.isPending
            ) {
              closeModal();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-questions-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="application-questions-title"
                  className="text-lg font-semibold text-white"
                >
                  {canManage
                    ? "Manage application questions"
                    : "Application questions"}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  {canManage
                    ? "Add and customize questions for applicants."
                    : "These are the questions applicants are asked to answer."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saveMutation.isPending}
                aria-label="Close application questions"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:opacity-40"
              >
                <X size={18} />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="text-sm font-medium text-zinc-200">
                  Existing application fields
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-zinc-400">
                  <li>Minecraft username — required</li>
                  <li>Discord username — optional</li>
                  <li>Message — optional</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-medium text-zinc-200">
                    Custom questions
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    {questions.length} of {MAX_QUESTIONS} questions
                  </p>
                </div>

                {canManage && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={addQuestion}
                    disabled={
                      questions.length >= MAX_QUESTIONS ||
                      saveMutation.isPending
                    }
                    leftIcon={<Plus size={16} />}
                  >
                    Add question
                  </Button>
                )}
              </div>

              {questions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-700 px-5 py-8 text-center">
                  <p className="text-sm font-medium text-zinc-300">
                    No custom questions yet
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Applicants will only see the existing application fields.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((question, index) => (
                    <div
                      key={question.id}
                      className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-zinc-500">
                          QUESTION {index + 1}
                        </span>

                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveQuestion(index, -1)}
                              disabled={
                                index === 0 || saveMutation.isPending
                              }
                              aria-label="Move question up"
                              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowUp size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => moveQuestion(index, 1)}
                              disabled={
                                index === questions.length - 1 ||
                                saveMutation.isPending
                              }
                              aria-label="Move question down"
                              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowDown size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => removeQuestion(question.id)}
                              disabled={saveMutation.isPending}
                              aria-label={`Delete question ${index + 1}`}
                              className="rounded-lg p-2 text-red-400 transition hover:bg-red-400/10 hover:text-red-300 disabled:opacity-30"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      {canManage ? (
                        <Input
                          label="Question"
                          value={question.prompt}
                          onChange={(event) =>
                            updateQuestion(question.id, {
                              prompt: event.target.value,
                            })
                          }
                          maxLength={120}
                          disabled={saveMutation.isPending}
                          placeholder="e.g. Why do you want to join our server?"
                        />
                      ) : (
                        <div className="space-y-1.5">
                          <p className="text-sm font-medium text-zinc-300">
                            Question
                          </p>
                          <p className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2.5 text-sm text-zinc-200">
                            {question.prompt}
                          </p>
                        </div>
                      )}

                      {canManage ? (
                        <div className="space-y-2">
                          <label
                            htmlFor={`question-description-${question.id}`}
                            className="block text-sm font-medium text-zinc-300"
                          >
                            Description or instructions
                            <span className="ml-1 font-normal text-zinc-500">
                              (optional)
                            </span>
                          </label>

                          <Textarea
                            id={`question-description-${question.id}`}
                            value={question.description}
                            onChange={(event) =>
                              updateQuestion(question.id, {
                                description: event.target.value,
                              })
                            }
                            maxLength={300}
                            rows={2}
                            disabled={saveMutation.isPending}
                            placeholder="Give applicants additional context..."
                          />
                        </div>
                      ) : (
                        question.description && (
                          <div className="space-y-1.5">
                            <p className="text-sm font-medium text-zinc-300">
                              Instructions
                            </p>
                            <p className="text-sm leading-6 text-zinc-400">
                              {question.description}
                            </p>
                          </div>
                        )
                      )}

                      {canManage ? (
                        <div className="space-y-2">
                          <label
                            htmlFor={`question-type-${question.id}`}
                            className="block text-sm font-medium text-zinc-300"
                          >
                            Answer type
                          </label>

                          <select
                            id={`question-type-${question.id}`}
                            value={question.question_type}
                            onChange={(event) =>
                              updateQuestionType(
                                question.id,
                                event.target.value as QuestionType,
                              )
                            }
                            disabled={saveMutation.isPending}
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-200 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10 disabled:opacity-50"
                          >
                            {QUESTION_TYPES.map((type) => (
                              <option key={type.value} value={type.value}>
                                {type.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <p className="text-sm font-medium text-zinc-300">
                            Answer type
                          </p>
                          <p className="text-sm text-zinc-400">
                            {QUESTION_TYPES.find(
                              (type) =>
                                type.value === question.question_type,
                            )?.label ?? question.question_type}
                          </p>
                        </div>
                      )}

                      {isChoiceQuestion(question.question_type) && (
                        <div className="space-y-3">
                          <p className="text-sm font-medium text-zinc-300">
                            Answer options
                          </p>

                          {question.options.map((option, optionIndex) => (
                            <div
                              key={`${question.id}-option-${optionIndex}`}
                              className="flex items-center gap-2"
                            >
                              {canManage ? (
                                <>
                                  <Input
                                    aria-label={`Option ${optionIndex + 1}`}
                                    value={option}
                                    onChange={(event) =>
                                      updateOption(
                                        question.id,
                                        optionIndex,
                                        event.target.value,
                                      )
                                    }
                                    maxLength={80}
                                    disabled={saveMutation.isPending}
                                    placeholder={`Option ${optionIndex + 1}`}
                                  />

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeOption(question.id, optionIndex)
                                    }
                                    disabled={
                                      question.options.length <= 2 ||
                                      saveMutation.isPending
                                    }
                                    aria-label={`Remove option ${optionIndex + 1}`}
                                    className="shrink-0 rounded-lg p-2 text-zinc-400 transition hover:bg-red-400/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </>
                              ) : (
                                <p className="w-full rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2.5 text-sm text-zinc-300">
                                  {option}
                                </p>
                              )}
                            </div>
                          ))}

                          {canManage && (
                            <button
                              type="button"
                              onClick={() => addOption(question.id)}
                              disabled={
                                question.options.length >= MAX_OPTIONS ||
                                saveMutation.isPending
                              }
                              className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400 transition hover:text-emerald-300 disabled:opacity-40"
                            >
                              <Plus size={14} />
                              Add option
                            </button>
                          )}
                        </div>
                      )}

                      <div className="border-t border-zinc-800 pt-4">
                        {canManage ? (
                          <label className="flex cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              checked={question.is_required}
                              onChange={(event) =>
                                updateQuestion(question.id, {
                                  is_required: event.target.checked,
                                })
                              }
                              disabled={saveMutation.isPending}
                              className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 text-emerald-400 accent-emerald-400 focus:ring-emerald-400/20"
                            />
                            <span className="text-sm text-zinc-300">
                              Require an answer to this question
                            </span>
                          </label>
                        ) : (
                          <p className="text-sm text-zinc-400">
                            {question.is_required
                              ? "Required question"
                              : "Optional question"}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950 px-5 py-4 sm:px-6">
              <p className="text-xs text-zinc-500">
                Changes only affect new applications.
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeModal}
                  disabled={saveMutation.isPending}
                >
                  Close
                </Button>

                {canManage && (
                  <Button
                    type="button"
                    onClick={() => void saveQuestions()}
                    disabled={!hasChanges || saveMutation.isPending}
                    loading={saveMutation.isPending}
                    leftIcon={<Save size={16} />}
                  >
                    {saveMutation.isPending ? "Saving..." : "Save questions"}
                  </Button>
                )}
              </div>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
