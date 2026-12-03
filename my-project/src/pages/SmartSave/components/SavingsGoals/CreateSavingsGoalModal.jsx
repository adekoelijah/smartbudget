
import {
  AlertCircle,
  CalendarDays,
  Loader2,
  Target,
  Wallet,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { validateSavingsGoal } from "../../../../utils/smartSave/savingsValidators";
import { DEFAULT_CURRENCY } from "../../../../config/smartSaveConfig";

/* =========================================================
   CONSTANTS
========================================================= */

const MAX_DESCRIPTION_LENGTH = 500;
const MAX_CURRENCY_LENGTH = 3;
const MAX_NAME_LENGTH = 100;

const DEFAULT_ERROR_MESSAGE =
  "Unable to save the savings goal. Please try again.";

/* =========================================================
   HELPERS
========================================================= */

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeString = (value) =>
  typeof value === "string"
    ? value.trim()
    : "";

const normalizeCurrency = (
  value,
  fallback = DEFAULT_CURRENCY
) => {
  const normalize = (input) =>
    normalizeString(input)
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, MAX_CURRENCY_LENGTH);

  return (
    normalize(value) ||
    normalize(fallback) ||
    DEFAULT_CURRENCY
  );
};

const normalizeDate = (value) => {
  if (!value) {
    return "";
  }

  const match = String(value).match(
    /^(\d{4}-\d{2}-\d{2})/
  );

  return match ? match[1] : "";
};

const normalizeAmount = (value) => {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return "";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0
    ? amount
    : "";
};

const getErrorMessage = (error) => {
  if (!error) {
    return DEFAULT_ERROR_MESSAGE;
  }

  if (typeof error === "string") {
    return (
      error.trim() ||
      DEFAULT_ERROR_MESSAGE
    );
  }

  const message =
    error?.response?.data?.message ??
    error?.response?.data?.error ??
    error?.data?.message ??
    error?.data?.error ??
    error?.message ??
    error?.error;

  return typeof message === "string" &&
    message.trim()
    ? message.trim()
    : DEFAULT_ERROR_MESSAGE;
};

/* =========================================================
   INITIAL FORM
========================================================= */

const buildInitialForm = (
  initialValues,
  currency
) => {
  const source = isObject(initialValues)
    ? initialValues
    : {};

  return {
    name: normalizeString(
      source.name ??
        source.title ??
        ""
    ).slice(0, MAX_NAME_LENGTH),

    targetAmount:
      source.targetAmount ??
      source.amount ??
      "",

    currency: normalizeCurrency(
      source.currency ?? currency,
      currency
    ),

    targetDate: normalizeDate(
      source.targetDate
    ),

    description: normalizeString(
      source.description
    ).slice(
      0,
      MAX_DESCRIPTION_LENGTH
    ),
  };
};

/* =========================================================
   VALIDATION NORMALIZER
========================================================= */

const normalizeValidationResult = (
  result
) => {
  if (result === true) {
    return {
      valid: true,
      errors: {},
    };
  }

  if (!isObject(result)) {
    return {
      valid: true,
      errors: {},
    };
  }

  if (isObject(result.errors)) {
    const errors = result.errors;

    return {
      valid:
        result.valid !== false &&
        Object.keys(errors).length === 0,
      errors,
    };
  }

  if (result.valid === false) {
    return {
      valid: false,
      errors: {
        form:
          result.message ||
          "Please review the goal details.",
      },
    };
  }

  if (result.valid === true) {
    return {
      valid: true,
      errors: {},
    };
  }

  return {
    valid: true,
    errors: {},
  };
};

/* =========================================================
   COMPONENT
========================================================= */

const CreateSavingsGoalModal = ({
  open = false,
  onClose,
  onSubmit,

  loading = false,

  initialValues = null,

  currency = DEFAULT_CURRENCY,

  title = "Create savings goal",
  submitLabel = "Create goal",

  className = "",
}) => {
  /* =======================================================
     FORM STATE
  ======================================================= */

  const [form, setForm] = useState(() =>
    buildInitialForm(
      initialValues,
      currency
    )
  );

  const [errors, setErrors] = useState({});

  const [submitError, setSubmitError] =
    useState("");

  /* =======================================================
     REFS
  ======================================================= */

  const mountedRef = useRef(false);
  const submissionIdRef = useRef(0);
  const nameInputRef = useRef(null);
  const previousOpenRef = useRef(false);
  const previousInitialValuesKey =
    useRef("");

  /* =======================================================
     MOUNT TRACKING
  ======================================================= */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* =======================================================
     INITIAL VALUES KEY
  ======================================================= */

  const initialValuesKey = useMemo(() => {
    if (!isObject(initialValues)) {
      return "new";
    }

    return JSON.stringify({
      id:
        initialValues.id ??
        initialValues._id ??
        initialValues.goalId ??
        null,

      name:
        initialValues.name ??
        initialValues.title ??
        "",

      targetAmount:
        initialValues.targetAmount ??
        initialValues.amount ??
        "",

      currency:
        initialValues.currency ??
        currency,

      targetDate:
        initialValues.targetDate ??
        "",

      description:
        initialValues.description ??
        "",
    });
  }, [
    initialValues,
    currency,
  ]);

  /* =======================================================
     FORM RESET
  ======================================================= */

  useEffect(() => {
    const justOpened =
      open && !previousOpenRef.current;

    const valuesChanged =
      previousInitialValuesKey.current !==
      initialValuesKey;

    if (
      justOpened ||
      (open && valuesChanged)
    ) {
      setForm(
        buildInitialForm(
          initialValues,
          currency
        )
      );

      setErrors({});
      setSubmitError("");

      previousInitialValuesKey.current =
        initialValuesKey;
    }

    previousOpenRef.current = open;
  }, [
    open,
    initialValues,
    currency,
    initialValuesKey,
  ]);

  /* =======================================================
     FIELD UPDATE
  ======================================================= */

  const updateField = useCallback(
    (field, value) => {
      setForm((previous) => ({
        ...previous,
        [field]: value,
      }));

      setErrors((previous) => {
        if (!previous[field]) {
          return previous;
        }

        const next = {
          ...previous,
        };

        delete next[field];

        return next;
      });

      setSubmitError("");
    },
    []
  );

  /* =======================================================
     FIELD ERROR
  ======================================================= */

  const getFieldError = useCallback(
    (field) => {
      const value = errors?.[field];

      if (Array.isArray(value)) {
        return value[0] || "";
      }

      if (typeof value === "string") {
        return value;
      }

      return "";
    },
    [errors]
  );

  /* =======================================================
     PAYLOAD
  ======================================================= */

  const buildPayload = useCallback(() => {
    const targetAmount =
      normalizeAmount(
        form.targetAmount
      );

    return {
      name: normalizeString(
        form.name
      ),

      targetAmount,

      currency: normalizeCurrency(
        form.currency,
        currency
      ),

      targetDate: normalizeDate(
        form.targetDate
      ),

      ...(normalizeString(
        form.description
      )
        ? {
            description:
              normalizeString(
                form.description
              ),
          }
        : {}),
    };
  }, [
    form,
    currency,
  ]);

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateForm = useCallback(
    (values) => {
      const localErrors = {};

      if (!values.name) {
        localErrors.name =
          "Savings goal name is required";
      }

      if (
        values.targetAmount === "" ||
        !Number.isFinite(
          Number(values.targetAmount)
        ) ||
        Number(values.targetAmount) <= 0
      ) {
        localErrors.targetAmount =
          "Target amount must be greater than zero";
      }

      if (!values.targetDate) {
        localErrors.targetDate =
          "Target date is required";
      }

      if (
        values.targetDate &&
        !/^\d{4}-\d{2}-\d{2}$/.test(
          values.targetDate
        )
      ) {
        localErrors.targetDate =
          "Please provide a valid target date";
      }

      if (
        Object.keys(localErrors).length > 0
      ) {
        return {
          valid: false,
          errors: localErrors,
        };
      }

      try {
        return normalizeValidationResult(
          validateSavingsGoal(values)
        );
      } catch (error) {
        return {
          valid: false,
          errors: {
            form:
              getErrorMessage(error),
          },
        };
      }
    },
    []
  );

  /* =======================================================
     SUBMIT
  ======================================================= */

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();

      if (!open || loading) {
        return;
      }

      setSubmitError("");

      const nextPayload =
        buildPayload();

      /*
       * Validate exactly what will be submitted.
       */
      const validation =
        validateForm(nextPayload);

      if (!validation.valid) {
        setErrors(
          validation.errors || {}
        );

        return;
      }

      /*
       * Defensive backend-contract check.
       */
      if (
        !nextPayload.name ||
        nextPayload.targetAmount === "" ||
        nextPayload.targetAmount <= 0 ||
        !nextPayload.targetDate
      ) {
        setErrors({
          name:
            !nextPayload.name
              ? "Savings goal name is required"
              : "",

          targetAmount:
            nextPayload.targetAmount === "" ||
            nextPayload.targetAmount <= 0
              ? "Target amount must be greater than zero"
              : "",

          targetDate:
            !nextPayload.targetDate
              ? "Target date is required"
              : "",
        });

        return;
      }

      setErrors({});

      if (
        typeof onSubmit !== "function"
      ) {
        setSubmitError(
          "Goal submission is not configured."
        );

        return;
      }

      const submissionId =
        ++submissionIdRef.current;

      try {
        const result =
          await onSubmit(
            nextPayload
          );

        if (result === false) {
          throw new Error(
            DEFAULT_ERROR_MESSAGE
          );
        }

        if (
          !mountedRef.current ||
          submissionId !==
            submissionIdRef.current
        ) {
          return;
        }
      } catch (error) {
        if (
          !mountedRef.current ||
          submissionId !==
            submissionIdRef.current
        ) {
          return;
        }

        setSubmitError(
          getErrorMessage(error)
        );
      }
    },
    [
      open,
      loading,
      buildPayload,
      validateForm,
      onSubmit,
    ]
  );

  /* =======================================================
     CLOSE
  ======================================================= */

  const handleClose = useCallback(() => {
    if (loading) {
      return;
    }

    ++submissionIdRef.current;

    setErrors({});
    setSubmitError("");

    onClose?.();
  }, [
    loading,
    onClose,
  ]);

  /* =======================================================
     ESCAPE KEY
  ======================================================= */

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      handleClose();
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    open,
    handleClose,
  ]);

  /* =======================================================
     BODY SCROLL LOCK
  ======================================================= */

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [open]);

  /* =======================================================
     INITIAL FOCUS
  ======================================================= */

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const timer =
      window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 50);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, initialValuesKey]);

  /* =======================================================
     TODAY
  ======================================================= */

  const today = useMemo(() => {
    const date = new Date();

    const year =
      date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }, []);

  /* =======================================================
     DISPLAY VALUES
  ======================================================= */

  const targetAmountNumber =
    Number(form.targetAmount);

  const formattedTargetAmount =
    Number.isFinite(
      targetAmountNumber
    ) &&
    targetAmountNumber > 0
      ? formatSavingsCurrency(
          targetAmountNumber,
          form.currency
        )
      : "";

  const isBusy = Boolean(loading);

  const nameError =
    getFieldError("name");

  const targetAmountError =
    getFieldError("targetAmount");

  const currencyError =
    getFieldError("currency");

  const targetDateError =
    getFieldError("targetDate");

  const descriptionError =
    getFieldError("description");

  const formError =
    getFieldError("form");

  /* =======================================================
     BACKDROP
  ======================================================= */

  const handleBackdropMouseDown =
    useCallback(
      (event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          handleClose();
        }
      },
      [handleClose]
    );

  if (!open) {
    return null;
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div
      className="z-[100] fixed inset-0 flex justify-center items-center p-4 sm:p-6"
      role="presentation"
      onMouseDown={
        handleBackdropMouseDown
      }
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
        aria-hidden="true"
      /
      >

      {/* Modal */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-savings-goal-title"
        aria-describedby="create-savings-goal-description"
        aria-busy={isBusy}
        className={`
          relative z-10
          w-full max-w-lg
          max-h-[calc(100vh-2rem)]
          overflow-y-auto
          rounded-2xl
          border border-slate-200
          bg-white
          shadow-2xl
          ${className}
        `}
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        {/* HEADER */}
        <header
          className="flex justify-between items-start gap-4 px-5 sm:px-6 py-4 border-slate-200 border-b"
        >
          <div
            className="flex items-start gap-3 min-w-0"
          >
            <div
              className="flex justify-center items-center bg-blue-50 rounded-xl w-10 h-10 text-blue-600 shrink-0"
              aria-hidden="true"
            >
              <Target
                size={20}
                strokeWidth={2}
              />
            </div>

            <div
              className="min-w-0"
            >
              <h2
                id="create-savings-goal-title"
                className="font-semibold text-slate-900 text-base"
              >
                {title}
              </h2>

              <p
                id="create-savings-goal-description"
                className="mt-1 text-slate-500 text-sm leading-5"
              >
                Define what you want to
                save for and your target
                amount.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Close savings goal dialog"
            className="flex justify-center items-center hover:bg-slate-100 disabled:opacity-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-9 h-9 text-slate-500 hover:text-slate-700 transition disabled:cursor-not-allowed shrink-0"
          >
            <X
              size={18}
              aria-hidden="true"
            />
          </button>
        </header>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 px-5 sm:px-6 py-5"
        >
          {/* GENERAL ERROR */}
          {(formError || submitError) && (
            <div
              role="alert"
              className="flex items-start gap-3 bg-red-50 px-4 py-3 border border-red-200 rounded-xl text-red-700 text-sm"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              /
              >

              <span>
                {submitError ||
                  formError}
              </span>
            </div>
          )}

          {/* GOAL NAME */}
          <div>
            <label
              htmlFor="saving-goal-name"
              className="block mb-2 font-medium text-slate-700 text-sm"
            >
              Goal name
            </label>

            <input
              ref={nameInputRef}
              id="saving-goal-name"
              type="text"
              value={form.name}
              onChange={(event) =>
                updateField(
                  "name",
                  event.target.value
                )
              }
              placeholder="e.g. Emergency fund"
              autoComplete="off"
              disabled={isBusy}
              maxLength={MAX_NAME_LENGTH}
              required
              aria-invalid={Boolean(
                nameError
              )}
              aria-describedby={
                nameError
                  ? "saving-goal-name-error"
                  : undefined
              }
              className="bg-white disabled:bg-slate-50 px-4 py-3 border border-slate-300 focus:border-blue-500 rounded-xl outline-none focus:ring-4 focus:ring-blue-500/10 w-full text-slate-900 placeholder:text-slate-400 text-sm transition disabled:cursor-not-allowed"
            />

            {nameError && (
              <p
                id="saving-goal-name-error"
                className="mt-1.5 text-red-600 text-xs"
              >
                {nameError}
              </p>
            )}
          </div>

          {/* AMOUNT + CURRENCY */}
          <div
            className="gap-4 grid grid-cols-1 sm:grid-cols-[1fr_110px]"
          >
            {/* AMOUNT */}
            <div>
              <label
                htmlFor="saving-goal-target"
                className="block mb-2 font-medium text-slate-700 text-sm"
              >
                Target amount
              </label>

              <div
                className="relative"
              >
                <Wallet
                  size={17}
                  className="top-1/2 left-3 absolute text-slate-400 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                /
                >

                <input
                  id="saving-goal-target"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={
                    form.targetAmount
                  }
                  onChange={(event) =>
                    updateField(
                      "targetAmount",
                      event.target.value
                    )
                  }
                  placeholder="0.00"
                  disabled={isBusy}
                  required
                  aria-invalid={Boolean(
                    targetAmountError
                  )}
                  aria-describedby={
                    targetAmountError
                      ? "saving-goal-target-error"
                      : formattedTargetAmount
                        ? "saving-goal-target-preview"
                        : undefined
                  }
                  className="bg-white disabled:bg-slate-50 py-3 pr-4 pl-10 border border-slate-300 focus:border-blue-500 rounded-xl outline-none focus:ring-4 focus:ring-blue-500/10 w-full text-slate-900 placeholder:text-slate-400 text-sm transition disabled:cursor-not-allowed"
                />
              </div>

              {targetAmountError && (
                <p
                  id="saving-goal-target-error"
                  className="mt-1.5 text-red-600 text-xs"
                >
                  {targetAmountError}
                </p>
              )}

              {formattedTargetAmount && (
                <p
                  id="saving-goal-target-preview"
                  className="mt-1.5 text-slate-500 text-xs"
                >
                  Target:{" "}
                  <span
                    className="font-medium text-slate-700"
                  >
                    {
                      formattedTargetAmount
                    }
                  </span>
                </p>
              )}
            </div>

            {/* CURRENCY */}
            <div>
              <label
                htmlFor="saving-goal-currency"
                className="block mb-2 font-medium text-slate-700 text-sm"
              >
                Currency
              </label>

              <input
                id="saving-goal-currency"
                type="text"
                value={form.currency}
                onChange={(event) =>
                  updateField(
                    "currency",
                    event.target.value
                      .toUpperCase()
                      .replace(
                        /[^A-Z]/g,
                        ""
                      )
                      .slice(
                        0,
                        MAX_CURRENCY_LENGTH
                      )
                  )
                }
                maxLength={
                  MAX_CURRENCY_LENGTH
                }
                autoComplete="off"
                disabled={isBusy}
                aria-invalid={Boolean(
                  currencyError
                )}
                aria-describedby={
                  currencyError
                    ? "saving-goal-currency-error"
                    : undefined
                }
                className="bg-white disabled:bg-slate-50 px-4 py-3 border border-slate-300 focus:border-blue-500 rounded-xl outline-none focus:ring-4 focus:ring-blue-500/10 w-full font-medium text-slate-900 text-sm uppercase transition disabled:cursor-not-allowed"
              />

              {currencyError && (
                <p
                  id="saving-goal-currency-error"
                  className="mt-1.5 text-red-600 text-xs"
                >
                  {currencyError}
                </p>
              )}
            </div>
          </div>

          {/* TARGET DATE */}
          <div>
            <label
              htmlFor="saving-goal-date"
              className="block mb-2 font-medium text-slate-700 text-sm"
            >
              Target date
              <span
                className="ml-1 font-normal text-red-500"
              >
                *
              </span>
            </label>

            <div
              className="relative"
            >
              <CalendarDays
                size={17}
                className="top-1/2 left-3 absolute text-slate-400 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              /
              >

              <input
                id="saving-goal-date"
                type="date"
                value={
                  form.targetDate
                }
                onChange={(event) =>
                  updateField(
                    "targetDate",
                    event.target.value
                  )
                }
                min={today}
                disabled={isBusy}
                required
                aria-invalid={Boolean(
                  targetDateError
                )}
                aria-describedby={
                  targetDateError
                    ? "saving-goal-date-error"
                    : undefined
                }
                className="bg-white disabled:bg-slate-50 py-3 pr-4 pl-10 border border-slate-300 focus:border-blue-500 rounded-xl outline-none focus:ring-4 focus:ring-blue-500/10 w-full text-slate-900 text-sm transition disabled:cursor-not-allowed"
              />
            </div>

            {targetDateError && (
              <p
                id="saving-goal-date-error"
                className="mt-1.5 text-red-600 text-xs"
              >
                {targetDateError}
              </p>
            )}
          </div>

          {/* DESCRIPTION */}
          <div>
            <div
              className="flex justify-between items-center mb-2"
            >
              <label
                htmlFor="saving-goal-description"
                className="font-medium text-slate-700 text-sm"
              >
                Description
                <span
                  className="ml-1 font-normal text-slate-400"
                >
                  (optional)
                </span>
              </label>

              <span
                className="text-slate-400 text-xs"
              >
                {
                  form.description.length
                }
                /
                {
                  MAX_DESCRIPTION_LENGTH
                }
              </span>
            </div>

            <textarea
              id="saving-goal-description"
              value={
                form.description
              }
              onChange={(event) =>
                updateField(
                  "description",
                  event.target.value.slice(
                    0,
                    MAX_DESCRIPTION_LENGTH
                  )
                )
              }
              rows={3}
              maxLength={
                MAX_DESCRIPTION_LENGTH
              }
              placeholder="What are you saving this money for?"
              disabled={isBusy}
              aria-invalid={Boolean(
                descriptionError
              )}
              aria-describedby={
                descriptionError
                  ? "saving-goal-description-error"
                  : undefined
              }
              className="bg-white disabled:bg-slate-50 px-4 py-3 border border-slate-300 focus:border-blue-500 rounded-xl outline-none focus:ring-4 focus:ring-blue-500/10 w-full text-slate-900 placeholder:text-slate-400 text-sm leading-5 transition resize-none disabled:cursor-not-allowed"
            />

            {descriptionError && (
              <p
                id="saving-goal-description-error"
                className="mt-1.5 text-red-600 text-xs"
              >
                {descriptionError}
              </p>
            )}
          </div>

          {/* ACTIONS */}
          <div
            className="flex sm:flex-row flex-col-reverse sm:justify-end gap-3 pt-5 border-slate-100 border-t"
          >
            <button
              type="button"
              onClick={handleClose}
              disabled={isBusy}
              className="bg-white hover:bg-slate-50 disabled:opacity-50 px-5 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-400/30 font-medium text-slate-700 text-sm transition disabled:cursor-not-allowed"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 shadow-sm px-5 py-3 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 font-semibold text-white text-sm transition disabled:cursor-not-allowed"
            >
              {isBusy ? (
                <>
                  <Loader2
                    size={17}
                    className="animate-spin"
                    aria-hidden="true"
                  /
                  >

                  <span>
                    Creating...
                  </span>
                </>
              ) : (
                <>
                  <Target
                    size={17}
                    aria-hidden="true"
                  />

                  <span>
                    {submitLabel}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default CreateSavingsGoalModal;
